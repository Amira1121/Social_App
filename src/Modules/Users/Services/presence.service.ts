import type { NextFunction, Request, Response } from "express";
import { UserRepository } from "../../../DB/Repositories/user.repository.ts";
import { UserModel } from "../../../DB/Models/user.model.ts";
import type { IUser } from "../../../Common/Interface/user.interface.ts";
import type { UpdateQuery } from "mongoose";

class PresenceService {
    private userRepo = new UserRepository(UserModel);

    private async ensureUser(userId: string) {
        return await this.userRepo.findById(userId);
    }

    setOnline = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { userId } = req.body as { userId: string };

            const user = await this.ensureUser(userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            await this.userRepo.updateById(userId, {
                online: true,
                lastSeen: new Date(),
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "User marked as online" });
        } catch (error) {
            return next(error);
        }
    };

    setOffline = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { userId } = req.body as { userId: string };

            const user = await this.ensureUser(userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            await this.userRepo.updateById(userId, {
                online: false,
                lastSeen: new Date(),
                typingTo: null,
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "User marked as offline" });
        } catch (error) {
            return next(error);
        }
    };

    startTyping = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { userId, targetUserId } = req.body as { userId: string; targetUserId: string };

            const user = await this.ensureUser(userId);
            const targetUser = await this.ensureUser(targetUserId);

            if (!user || !targetUser) {
                return res.status(404).json({ message: "User not found" });
            }

            await this.userRepo.updateById(userId, {
                typingTo: targetUserId,
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "Typing status updated" });
        } catch (error) {
            return next(error);
        }
    };

    stopTyping = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { userId } = req.body as { userId: string };

            const user = await this.ensureUser(userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            await this.userRepo.updateById(userId, {
                typingTo: null,
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "Typing status cleared" });
        } catch (error) {
            return next(error);
        }
    };

    getPresence = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { userId } = req.params as { userId: string };

            const user = await this.ensureUser(userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            return res.status(200).json({
                message: "Presence fetched successfully",
                data: {
                    online: user.online ?? false,
                    lastSeen: user.lastSeen ?? null,
                    typingTo: user.typingTo ? String(user.typingTo) : null,
                },
            });
        } catch (error) {
            return next(error);
        }
    };
}

export default new PresenceService();
