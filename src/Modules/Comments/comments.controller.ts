import { Router } from "express";
import CommentsService from "./Services/comments.service.ts";
import { authentication } from "../../Middleware/authentication.middleware.ts";
import { validate } from "../../Utils/index.ts";
import {
    createCommentSchema,
    updateCommentSchema,
    freezeCommentSchema,
    deleteCommentSchema,
    commentParamsSchema,
} from "./Validators/comment.validation.ts";

const commentsController = Router();

commentsController.post(
    "/",
    authentication,
    validate(createCommentSchema),
    CommentsService.createComment
);

commentsController.patch(
    "/",
    authentication,
    validate(updateCommentSchema),
    CommentsService.updateComment
);

commentsController.post(
    "/freeze",
    authentication,
    validate(freezeCommentSchema),
    CommentsService.freezeComment
);

commentsController.delete(
    "/",
    authentication,
    validate(deleteCommentSchema),
    CommentsService.hardDeleteComment
);

commentsController.get(
    "/:commentId",
    validate(commentParamsSchema, "params"),
    CommentsService.getCommentById
);

commentsController.get(
    "/:commentId/replies",
    validate(commentParamsSchema, "params"),
    CommentsService.getCommentWithReplies
);

export { commentsController };
