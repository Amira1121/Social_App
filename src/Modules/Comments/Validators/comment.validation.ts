import * as zod from "zod";

const { z } = zod;

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createCommentSchema = z.object({
    postId: z.string().regex(objectIdRegex, "Invalid post identifier"),
    content: z.string().min(1, "Comment content is required"),
    parentCommentId: z.string().regex(objectIdRegex, "Invalid parent comment identifier").optional(),
});

export const updateCommentSchema = z.object({
    commentId: z.string().regex(objectIdRegex, "Invalid comment identifier"),
    content: z.string().min(1, "Comment content is required"),
});

export const freezeCommentSchema = z.object({
    commentId: z.string().regex(objectIdRegex, "Invalid comment identifier"),
    freeze: z.boolean(),
});

export const deleteCommentSchema = z.object({
    commentId: z.string().regex(objectIdRegex, "Invalid comment identifier"),
});

export const commentParamsSchema = z.object({
    commentId: z.string().regex(objectIdRegex, "Invalid comment identifier"),
});
