import { BaseRepository } from "./base.repository.ts";
import type { IPost } from "../../Common/Interface/post.interface.ts";
import type { Model } from "mongoose";

export class PostRepository extends BaseRepository<IPost> {
    constructor(model: Model<IPost>) {
        super(model);
    }
}
