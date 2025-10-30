import mongoose, { Schema } from "mongoose";
import type { IPost } from "../../Common/Interface/post.interface.ts";
import { PostVisibilityEnum } from "../../Common/Enums/post.enum.ts";

const objectId = Schema.Types.ObjectId;

const postSchema = new Schema<IPost>({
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
    media: {
        type: [String],
        default: [],
    },
    tags: {
        type: [String],
        default: [],
        index: true,
    },
    likes: {
        type: [objectId],
        ref: "User",
        default: [],
    },
    isFrozen: {
        type: Boolean,
        default: false,
    },
    deletedAt: {
        type: Date,
    },
    visibility: {
        type: String,
        enum: Object.values(PostVisibilityEnum),
        default: PostVisibilityEnum.PUBLIC,
    },
    commentsCount: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

const PostModel = mongoose.model<IPost>("Post", postSchema);

export { PostModel };
