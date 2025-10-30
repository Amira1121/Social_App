import { Router } from "express";
import PostsService from "./Services/posts.service.ts";
import { authentication } from "../../Middleware/authentication.middleware.ts";
import { validate } from "../../Utils/index.ts";
import {
    createPostSchema,
    updatePostSchema,
    likePostSchema,
    unlikePostSchema,
    freezePostSchema,
    deletePostSchema,
    getPostParamsSchema,
} from "./Validators/post.validation.ts";

const postsController = Router();

postsController.post(
    "/",
    authentication,
    validate(createPostSchema),
    PostsService.createPost
);

postsController.patch(
    "/",
    authentication,
    validate(updatePostSchema),
    PostsService.updatePost
);

postsController.post(
    "/like",
    authentication,
    validate(likePostSchema),
    PostsService.likePost
);

postsController.post(
    "/unlike",
    authentication,
    validate(unlikePostSchema),
    PostsService.unlikePost
);

postsController.post(
    "/freeze",
    authentication,
    validate(freezePostSchema),
    PostsService.freezePost
);

postsController.delete(
    "/",
    authentication,
    validate(deletePostSchema),
    PostsService.hardDeletePost
);

postsController.get(
    "/:postId",
    validate(getPostParamsSchema, "params"),
    PostsService.getPostById
);

export { postsController };


