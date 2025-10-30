import { BaseRepository } from "./base.repository.ts";
import type { IComment } from "../../Common/Interface/comment.interface.ts";
import type { Model } from "mongoose";

export class CommentRepository extends BaseRepository<IComment> {
    constructor(model: Model<IComment>) {
        super(model);
    }
}
