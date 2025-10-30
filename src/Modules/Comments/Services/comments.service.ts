import type { NextFunction, Request, Response } from "express";
import type { FilterQuery, UpdateQuery } from "mongoose";
import type { AuthenticatedRequest } from "../../../Middleware/authentication.middleware.ts";
import { CommentRepository } from "../../../DB/Repositories/comment.repository.ts";
import { CommentModel } from "../../../DB/Models/comment.model.ts";
import { PostRepository } from "../../../DB/Repositories/post.repository.ts";
import { PostModel } from "../../../DB/Models/post.model.ts";
import type { IComment } from "../../../Common/Interface/comment.interface.ts";
import type { IPost } from "../../../Common/Interface/post.interface.ts";
import type { IUser } from "../../../Common/Interface/user.interface.ts";

class CommentsService {
    private commentRepo = new CommentRepository(CommentModel);
    private postRepo = new PostRepository(PostModel);

    private getCurrentUser(req: Request, res: Response): { userId: string | null; user: IUser | null } {
        const authenticatedReq = req as AuthenticatedRequest;
        const user = authenticatedReq.user ?? null;
        if (!user) {
            res.status(401).json({ message: "Authentication required" });
            return { userId: null, user: null };
        }
        const identifier = (user as unknown as { _id?: unknown; id?: unknown })._id ?? (user as unknown as { id?: unknown }).id;
        const userId = identifier ? String(identifier) : null;
        return { userId, user: user as IUser };
    }

    private serializeComment(comment: IComment & { _id?: unknown }) {
        const clone = JSON.parse(JSON.stringify(comment)) as IComment & { _id?: string };
        if (clone._id) {
            clone._id = String(clone._id);
        }
        if (clone.post) clone.post = String(clone.post);
        if (clone.author) clone.author = String(clone.author);
        if (clone.parentComment) clone.parentComment = clone.parentComment ? String(clone.parentComment) : null;
        return clone;
    }

    private async ensurePostExists(postId: string) {
        return await this.postRepo.findById(postId);
    }

    private async gatherDescendantIds(commentId: string): Promise<string[]> {
        const visited = new Set<string>();
        const queue = [commentId];
        while (queue.length) {
            const current = queue.shift() as string;
            if (visited.has(current)) {
                continue;
            }
            visited.add(current);
            const children = await CommentModel.find({ parentComment: current }, { _id: 1 }).lean();
            for (const child of children) {
                queue.push(String(child._id));
            }
        }
        return Array.from(visited);
    }

    createComment = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { postId, content, parentCommentId } = req.body as {
                postId: string;
                content: string;
                parentCommentId?: string;
            };

            const post = await this.ensurePostExists(postId);
            if (!post) {
                return res.status(404).json({ message: "Post not found" });
            }
            if (post.isFrozen) {
                return res.status(400).json({ message: "Post is frozen. Comments are disabled." });
            }

            let parentComment: (IComment & { _id?: unknown }) | null = null;
            if (parentCommentId) {
                parentComment = await this.commentRepo.findById(parentCommentId);
                if (!parentComment) {
                    return res.status(404).json({ message: "Parent comment not found" });
                }
                if (parentComment.isFrozen) {
                    return res.status(400).json({ message: "Parent comment is frozen" });
                }
            }

            const comment = await this.commentRepo.createnewDocument({
                post: postId,
                author: userId,
                content,
                parentComment: parentCommentId ?? null,
                isFrozen: false,
                repliesCount: 0,
            });

            await this.postRepo.updateById(postId, {
                $inc: { commentsCount: 1 },
            } as UpdateQuery<IPost>);

            if (parentCommentId) {
                await this.commentRepo.updateById(parentCommentId, {
                    $inc: { repliesCount: 1 },
                } as UpdateQuery<IComment>);
            }

            return res.status(201).json({
                message: "Comment created successfully",
                data: { comment: this.serializeComment(comment) },
            });
        } catch (error) {
            return next(error);
        }
    };

    updateComment = async (req: Request, res: Response, next: NextFunction) => {
        const { userId, user } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { commentId, content } = req.body as { commentId: string; content: string };

            const existingComment = await this.commentRepo.findById(commentId);
            if (!existingComment) {
                return res.status(404).json({ message: "Comment not found" });
            }

            const isOwner = String((existingComment as unknown as { author?: unknown }).author) === userId;
            if (!isOwner && user.role !== "admin") {
                return res.status(403).json({ message: "You are not allowed to update this comment" });
            }

            if (existingComment.isFrozen && user.role !== "admin") {
                return res.status(400).json({ message: "Comment is frozen and cannot be updated" });
            }

            const updatedComment = await this.commentRepo.updateById(commentId, {
                content,
            } as UpdateQuery<IComment>);

            return res.status(200).json({
                message: "Comment updated successfully",
                data: { comment: this.serializeComment(updatedComment as IComment & { _id?: unknown }) },
            });
        } catch (error) {
            return next(error);
        }
    };

    freezeComment = async (req: Request, res: Response, next: NextFunction) => {
        const { userId, user } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { commentId, freeze } = req.body as { commentId: string; freeze: boolean };

            const existingComment = await this.commentRepo.findById(commentId);
            if (!existingComment) {
                return res.status(404).json({ message: "Comment not found" });
            }

            const isOwner = String((existingComment as unknown as { author?: unknown }).author) === userId;
            if (!isOwner && user.role !== "admin") {
                return res.status(403).json({ message: "You are not allowed to update this comment" });
            }

            const updatedComment = await this.commentRepo.updateById(commentId, {
                isFrozen: freeze,
            } as UpdateQuery<IComment>);

            return res.status(200).json({
                message: freeze ? "Comment frozen successfully" : "Comment unfrozen successfully",
                data: { comment: this.serializeComment(updatedComment as IComment & { _id?: unknown }) },
            });
        } catch (error) {
            return next(error);
        }
    };

    hardDeleteComment = async (req: Request, res: Response, next: NextFunction) => {
        const { userId, user } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { commentId } = req.body as { commentId: string };

            const existingComment = await this.commentRepo.findById(commentId);
            if (!existingComment) {
                return res.status(404).json({ message: "Comment not found" });
            }

            const isOwner = String((existingComment as unknown as { author?: unknown }).author) === userId;
            if (!isOwner && user.role !== "admin") {
                return res.status(403).json({ message: "You are not allowed to delete this comment" });
            }

            const idsToDelete = await this.gatherDescendantIds(commentId);

            const deleteFilter = { _id: { $in: idsToDelete } } as FilterQuery<IComment>;
            const deletionResult = await this.commentRepo.deleteMany(deleteFilter);

            if (deletionResult > 0) {
                await this.postRepo.updateById(String(existingComment.post), {
                    $inc: { commentsCount: -deletionResult },
                } as UpdateQuery<IPost>);
            }

            if (existingComment.parentComment) {
                const parentId = String(existingComment.parentComment);
                const directRepliesCount = await CommentModel.countDocuments({ parentComment: parentId });
                await this.commentRepo.updateById(parentId, {
                    repliesCount: directRepliesCount,
                } as UpdateQuery<IComment>);
            }

            return res.status(200).json({
                message: "Comment deleted successfully",
                data: { deletedCount: deletionResult },
            });
        } catch (error) {
            return next(error);
        }
    };

    getCommentById = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { commentId } = req.params as { commentId: string };

            const comment = await CommentModel.findById(commentId)
                .populate("author", "firstName lastName profilePicture role")
                .lean();

            if (!comment) {
                return res.status(404).json({ message: "Comment not found" });
            }

            return res.status(200).json({
                message: "Comment fetched successfully",
                data: { comment: this.serializeComment(comment as IComment & { _id?: unknown }) },
            });
        } catch (error) {
            return next(error);
        }
    };

    getCommentWithReplies = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { commentId } = req.params as { commentId: string };

            const comment = await CommentModel.findById(commentId).lean();
            if (!comment) {
                return res.status(404).json({ message: "Comment not found" });
            }

            const replies = await CommentModel.find({ parentComment: commentId })
                .sort({ createdAt: 1 })
                .lean();

            return res.status(200).json({
                message: "Comment and replies fetched successfully",
                data: {
                    comment: this.serializeComment(comment as IComment & { _id?: unknown }),
                    replies: replies.map((reply) => this.serializeComment(reply as IComment & { _id?: unknown })),
                },
            });
        } catch (error) {
            return next(error);
        }
    };
}

export default new CommentsService();
