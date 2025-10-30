import { BaseRepository } from "./base.repository.ts";
import type { IUser } from "../../Common/Interface/user.interface.ts";
import type { Model } from 'mongoose';

export class UserRepository extends BaseRepository<IUser> {
    constructor(model: Model<IUser>) {
        super(model);
    }

    // You can add user-specific repository methods here
    // For example:
    // async findByEmail(email: string): Promise<IUser | null> {
    //     return this.findOneDocument({ email });
    // }
}
