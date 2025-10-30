import type { NextFunction, Request, Response } from "express";
import type { FilterQuery, UpdateQuery } from "mongoose";
import { PostRepository } from "../../../DB/Repositories/post.repository.ts";
import { PostModel } from "../../../DB/Models/post.model.ts";
import { CommentRepository } from "../../../DB/Repositories/comment.repository.ts";
import { CommentModel } from "../../../DB/Models/comment.model.ts";
import type { AuthenticatedRequest } from "../../../Middleware/authentication.middleware.ts";
import type { IPost } from "../../../Common/Interface/post.interface.ts";
import type { IUser } from "../../../Common/Interface/user.interface.ts";
import { PostVisibilityEnum } from "../../../Common/Enums/post.enum.ts";
import type { IComment } from "../../../Common/Interface/comment.interface.ts";

class PostsService {
    private postRepo = new PostRepository(PostModel);
    private commentRepo = new CommentRepository(CommentModel);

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

    private serializePost(post: IPost & { _id?: unknown }) {
        const clone = JSON.parse(JSON.stringify(post)) as IPost & { _id?: string };
        if (clone._id) {
            clone._id = String(clone._id);
        }
        clone.likes = (clone.likes ?? []).map((like) => String(like));
        return clone;
    }

    createPost = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { content, media = [], tags = [], visibility = PostVisibilityEnum.PUBLIC } = req.body as {
                content: string;
                media?: string[];
                tags?: string[];
                visibility?: PostVisibilityEnum;
            };

            const post = await this.postRepo.createnewDocument({
                author: userId,
                content,
                media,
                tags,
                visibility,
                likes: [],
                isFrozen: false,
                commentsCount: 0,
            });

            return res.status(201).json({
                message: "Post created successfully",
                data: { post: this.serializePost(post) },
            });
        } catch (error) {
            return next(error);
        }
    };

    updatePost = async (req: Request, res: Response, next: NextFunction) => {
        const { userId, user } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { postId, content, media, tags, visibility } = req.body as Partial<IPost> & { postId: string };

            const existingPost = await this.postRepo.findById(postId);
            if (!existingPost) {
                return res.status(404).json({ message: "Post not found" });
            }

            const isOwner = String((existingPost as unknown as { author?: unknown }).author) === userId;
            if (!isOwner && user.role !== "admin") {
                return res.status(403).json({ message: "You are not allowed to update this post" });
            }

            if (existingPost.isFrozen && user.role !== "admin") {
                return res.status(400).json({ message: "Post is frozen and cannot be updated" });
            }

            const update: UpdateQuery<IPost> = {};
            if (content !== undefined) update.content = content;
            if (media !== undefined) update.media = media;
            if (tags !== undefined) update.tags = tags;
            if (visibility !== undefined) update.visibility = visibility;

            const updatedPost = await this.postRepo.updateById(postId, update);

            return res.status(200).json({
                message: "Post updated successfully",
                data: { post: this.serializePost(updatedPost as IPost & { _id?: unknown }) },
            });
        } catch (error) {
            return next(error);
        }
    };

    likePost = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { postId } = req.body as { postId: string };

            const post = await this.postRepo.updateById(postId, {
                $addToSet: { likes: userId },
            } as UpdateQuery<IPost>);

            if (!post) {
                return res.status(404).json({ message: "Post not found" });
            }

            return res.status(200).json({
                message: "Post liked successfully",
                data: { likes: post.likes.length },
            });
        } catch (error) {
            return next(error);
        }
    };

    unlikePost = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { postId } = req.body as { postId: string };

            const post = await this.postRepo.updateById(postId, {
                $pull: { likes: userId },
            } as UpdateQuery<IPost>);

            if (!post) {
                return res.status(404).json({ message: "Post not found" });
            }

            return res.status(200).json({
                message: "Post unliked successfully",
                data: { likes: post.likes.length },
            });
        } catch (error) {
            return next(error);
        }
    };

    freezePost = async (req: Request, res: Response, next: NextFunction) => {
        const { userId, user } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { postId, freeze } = req.body as { postId: string; freeze: boolean };

            const existingPost = await this.postRepo.findById(postId);
            if (!existingPost) {
                return res.status(404).json({ message: "Post not found" });
            }

            const isOwner = String((existingPost as unknown as { author?: unknown }).author) === userId;
            if (!isOwner && user.role !== "admin") {
                return res.status(403).json({ message: "You are not allowed to update this post" });
            }

            const updatedPost = await this.postRepo.updateById(postId, {
                isFrozen: freeze,
            } as UpdateQuery<IPost>);

            return res.status(200).json({
                message: freeze ? "Post frozen successfully" : "Post unfrozen successfully",
                data: { post: this.serializePost(updatedPost as IPost & { _id?: unknown }) },
            });
        } catch (error) {
            return next(error);
        }
    };

    hardDeletePost = async (req: Request, res: Response, next: NextFunction) => {
        const { userId, user } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { postId } = req.body as { postId: string };

            const existingPost = await this.postRepo.findById(postId);
            if (!existingPost) {
                return res.status(404).json({ message: "Post not found" });
            }

            const isOwner = String((existingPost as unknown as { author?: unknown }).author) === userId;
            if (!isOwner && user.role !== "admin") {
                return res.status(403).json({ message: "You are not allowed to delete this post" });
            }

            const removedComments = await this.commentRepo.deleteMany({ post: postId } as FilterQuery<IComment>);
            await this.postRepo.deleteById(postId);

            return res.status(200).json({
                message: "Post deleted successfully",
                data: { removedComments },
            });
        } catch (error) {
            return next(error);
        }
    };

    getPostById = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { postId } = req.params as { postId: string };

            const post = await PostModel.findById(postId)
                .populate("author", "firstName lastName profilePicture role")
                .lean();

            if (!post) {
                return res.status(404).json({ message: "Post not found" });
            }

            const serializedPost = this.serializePost(post as IPost & { _id?: unknown });

            return res.status(200).json({
                message: "Post fetched successfully",
                data: { post: serializedPost },
            });
        } catch (error) {
            return next(error);
        }
    };
}

export default new PostsService();
