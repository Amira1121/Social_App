import * as zod from "zod";
import { PostVisibilityEnum } from "../../../Common/index.ts";

const { z } = zod;
const objectIdRegex = /^[a-f\d]{24}$/i;

export const createPostSchema = z.object({
    content: z.string().min(1, "Post content is required"),
    media: z.array(z.string().min(1, "Media url cannot be empty")).optional(),
    tags: z.array(z.string().min(1, "Tag cannot be empty")).optional(),
    visibility: z
        .enum([
            PostVisibilityEnum.PUBLIC,
            PostVisibilityEnum.FRIENDS,
            PostVisibilityEnum.PRIVATE,
        ])
        .optional(),
});

const postIdField = z.string().regex(objectIdRegex, "Invalid post identifier");

export const updatePostSchema = z.object({
    postId: postIdField,
    content: z.string().min(1, "Post content cannot be empty").optional(),
    media: z.array(z.string().min(1, "Media url cannot be empty")).optional(),
    tags: z.array(z.string().min(1, "Tag cannot be empty")).optional(),
    visibility: z
        .enum([
            PostVisibilityEnum.PUBLIC,
            PostVisibilityEnum.FRIENDS,
            PostVisibilityEnum.PRIVATE,
        ])
        .optional(),
});

export const likePostSchema = z.object({ postId: postIdField });
export const unlikePostSchema = z.object({ postId: postIdField });

export const freezePostSchema = z.object({
    postId: postIdField,
    freeze: z.boolean(),
});

export const deletePostSchema = z.object({ postId: postIdField });

export const getPostParamsSchema = z.object({
    postId: postIdField,
});
