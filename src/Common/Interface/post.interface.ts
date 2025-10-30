import type { Types } from "mongoose";
import type { PostVisibilityEnum } from "../Enums/post.enum.ts";

interface IPost {
    author: string | Types.ObjectId;
    content: string;
    media?: string[];
    tags?: string[];
    likes: Array<string | Types.ObjectId>;
    isFrozen: boolean;
    deletedAt?: Date | null;
    visibility: PostVisibilityEnum;
    commentsCount: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export type { IPost };
