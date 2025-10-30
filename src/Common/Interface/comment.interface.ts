import type { Types } from "mongoose";

interface IComment {
    post: string | Types.ObjectId;
    author: string | Types.ObjectId;
    content: string;
    parentComment?: string | Types.ObjectId | null;
    isFrozen: boolean;
    deletedAt?: Date | null;
    repliesCount: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export type { IComment };
