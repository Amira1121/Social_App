import mongoose, { Schema } from "mongoose";
import type { IComment } from "../../Common/Interface/comment.interface.ts";

const objectId = Schema.Types.ObjectId;

const commentSchema = new Schema<IComment>({
    post: {
        type: objectId,
        ref: "Post",
        required: true,
        index: true,
    },
    author: {
        type: objectId,
        ref: "User",
        required: true,
        index: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
    },
    parentComment: {
        type: objectId,
        ref: "Comment",
        default: null,
        index: true,
    },
    isFrozen: {
        type: Boolean,
        default: false,
    },
    deletedAt: {
        type: Date,
    },
    repliesCount: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

const CommentModel = mongoose.model<IComment>("Comment", commentSchema);

export { CommentModel };
