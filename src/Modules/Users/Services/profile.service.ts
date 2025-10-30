import type { NextFunction, Request, Response } from "express";
import { UserRepository } from "../../../DB/Repositories/user.repository.ts";
import { UserModel } from "../../../DB/Models/user.model.ts";
import { comparerHash, encrypt, generateHash, localEmitter } from "../../../Utils/index.ts";
import { OTPTypeEnum } from "../../../Common/Enums/user.enum.ts";
import type { AuthenticatedRequest } from "../../../Middleware/authentication.middleware.ts";
import type { IUser, IOTP } from "../../../Common/Interface/user.interface.ts";
import type { UpdateQuery, FilterQuery } from "mongoose";

class ProfileService {
    private userRepo: UserRepository = new UserRepository(UserModel);

    private getCurrentUser(req: Request, res: Response): { user: IUser & { _id: unknown } | null; userId: string | null } {
        const authenticatedReq = req as AuthenticatedRequest;
        const user = authenticatedReq.user ?? null;
        if (!user) {
            res.status(401).json({ message: "Authentication required" });
            return { user: null, userId: null };
        }
        const userId = String((user as unknown as { _id?: unknown; id?: unknown })._id ?? (user as unknown as { id?: unknown }).id);
        return { user: user as IUser & { _id: unknown }, userId };
    }

    updatePassword = async (req: Request, res: Response, next: NextFunction) => {
        const { user, userId } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
            const freshUser = await this.userRepo.findById(userId);

            if (!freshUser) {
                return res.status(404).json({ message: "User not found" });
            }

            const isValidPassword = comparerHash(currentPassword, freshUser.password);

            if (!isValidPassword) {
                return res.status(400).json({ message: "Current password is incorrect" });
            }

            const hashedPassword = generateHash(newPassword);

            await this.userRepo.updateById(userId, { password: hashedPassword } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "Password updated successfully" });
        } catch (error) {
            return next(error);
        }
    };

    updateBasicInfo = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const {
                firstName,
                lastName,
                DOB,
                gender,
                phoneNumber,
                profilePicture,
                coverPicture,
                statusMessage,
                tags,
            } = req.body as Partial<IUser>;

            const update: UpdateQuery<IUser> = {};

            if (firstName !== undefined) update.firstName = firstName;
            if (lastName !== undefined) update.lastName = lastName;
            if (DOB !== undefined) update.DOB = DOB ? new Date(DOB) : undefined;
            if (gender !== undefined) update.gender = gender;
            if (profilePicture !== undefined) update.profilePicture = profilePicture;
            if (coverPicture !== undefined) update.coverPicture = coverPicture;
            if (statusMessage !== undefined) update.statusMessage = statusMessage;
            if (Array.isArray(tags)) update.tags = tags;
            if (phoneNumber !== undefined && phoneNumber !== null) {
                update.phoneNumber = encrypt(phoneNumber);
            }

            const updatedUser = await this.userRepo.updateById(userId, update);

            return res.status(200).json({ message: "Profile updated successfully", data: { user: updatedUser } });
        } catch (error) {
            return next(error);
        }
    };

    updateEmail = async (req: Request, res: Response, next: NextFunction) => {
        const { user, userId } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { newEmail } = req.body as { newEmail: string };

            const isSameEmail = user.email.toLowerCase() === newEmail.toLowerCase();
            if (isSameEmail) {
                return res.status(400).json({ message: "New email matches the current email" });
            }

            const existingUser = await this.userRepo.findOneDocument({ email: newEmail });
            if (existingUser) {
                return res.status(400).json({ message: "Email already in use" });
            }

            const otpValue = Math.floor(100000 + Math.random() * 900000).toString();
            const hashedOtp = generateHash(otpValue);

            await this.userRepo.updateById(userId, {
                $pull: { OTPS: { otpType: OTPTypeEnum.CONFIRMATION } },
            } as UpdateQuery<IUser>);

            const otpEntry: IOTP = {
                value: hashedOtp,
                expiresAt: new Date(Date.now() + 10 * 60 * 1000),
                otpType: OTPTypeEnum.CONFIRMATION,
            };

            await this.userRepo.updateById(userId, {
                email: newEmail,
                isVerified: false,
                $push: { OTPS: otpEntry as unknown },
            } as UpdateQuery<IUser>);

            localEmitter.emit("sendEmail", {
                to: newEmail,
                subject: "Confirm your new email address",
                content: `Your confirmation code is ${otpValue}`,
            });

            return res.status(200).json({
                message: "Email updated. Please confirm the new address via the sent OTP.",
            });
        } catch (error) {
            return next(error);
        }
    };

    blockUser = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { targetUserId } = req.body as { targetUserId: string };

            if (userId === targetUserId) {
                return res.status(400).json({ message: "You cannot block yourself" });
            }

            const targetUser = await this.userRepo.findById(targetUserId);
            if (!targetUser) {
                return res.status(404).json({ message: "Target user not found" });
            }

            await this.userRepo.updateById(userId, {
                $addToSet: { blockedUsers: targetUserId },
                $pull: {
                    friends: targetUserId,
                    friendRequests: targetUserId,
                    sentFriendRequests: targetUserId,
                },
            } as UpdateQuery<IUser>);

            await this.userRepo.updateById(targetUserId, {
                $pull: {
                    friends: userId,
                    friendRequests: userId,
                    sentFriendRequests: userId,
                },
                typingTo: null,
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "User blocked successfully" });
        } catch (error) {
            return next(error);
        }
    };

    unBlockUser = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { targetUserId } = req.body as { targetUserId: string };

            await this.userRepo.updateById(userId, {
                $pull: { blockedUsers: targetUserId },
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "User unblocked successfully" });
        } catch (error) {
            return next(error);
        }
    };

    deleteFriendRequest = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { targetUserId } = req.body as { targetUserId: string };

            await this.userRepo.updateById(userId, {
                $pull: { friendRequests: targetUserId, sentFriendRequests: targetUserId },
            } as UpdateQuery<IUser>);

            await this.userRepo.updateById(targetUserId, {
                $pull: { friendRequests: userId, sentFriendRequests: userId },
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "Friend request removed" });
        } catch (error) {
            return next(error);
        }
    };

    unFriend = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = this.getCurrentUser(req, res);
        if (!userId) {
            return;
        }

        try {
            const { targetUserId } = req.body as { targetUserId: string };

            await this.userRepo.updateById(userId, {
                $pull: { friends: targetUserId },
            } as UpdateQuery<IUser>);

            await this.userRepo.updateById(targetUserId, {
                $pull: { friends: userId },
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "Friend removed successfully" });
        } catch (error) {
            return next(error);
        }
    };

    sendEmailByTags = async (req: Request, res: Response, next: NextFunction) => {
        const { tags, subject, content } = req.body as { tags: string[]; subject: string; content: string };

        try {
            const users = await this.userRepo.findDocuments({ tags: { $in: tags } } as FilterQuery<IUser>);

            let delivered = 0;
            for (const user of users) {
                if (!user.email) {
                    continue;
                }
                localEmitter.emit("sendEmail", {
                    to: user.email,
                    subject,
                    content,
                });
                delivered += 1;
            }

            return res.status(200).json({
                message: "Emails queued successfully",
                data: { delivered, tags },
            });
        } catch (error) {
            return next(error);
        }
    };

    enableTwoFactor = async (req: Request, res: Response, next: NextFunction) => {
        const { user, userId } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            if (user.isTwoFactorEnabled) {
                return res.status(400).json({ message: "Two-factor authentication already enabled" });
            }

            const otpValue = Math.floor(100000 + Math.random() * 900000).toString();
            const hashedOtp = generateHash(otpValue);

            await this.userRepo.updateById(userId, {
                $pull: { OTPS: { otpType: OTPTypeEnum.TWO_FACTOR_ENABLE } },
                twoFactorPending: true,
            } as UpdateQuery<IUser>);

            await this.userRepo.updateById(userId, {
                $push: {
                    OTPS: {
                        value: hashedOtp,
                        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
                        otpType: OTPTypeEnum.TWO_FACTOR_ENABLE,
                    },
                },
                twoFactorPending: true,
            } as UpdateQuery<IUser>);

            localEmitter.emit("sendEmail", {
                to: user.email,
                subject: "Enable Two-Factor Authentication",
                content: `Use this code to enable 2FA: ${otpValue}`,
            });

            return res.status(200).json({ message: "OTP sent to your email to enable two-factor authentication" });
        } catch (error) {
            return next(error);
        }
    };

    confirmTwoFactor = async (req: Request, res: Response, next: NextFunction) => {
        const { user, userId } = this.getCurrentUser(req, res);
        if (!userId || !user) {
            return;
        }

        try {
            const { otp } = req.body as { otp: string };

            const freshUser = await this.userRepo.findById(userId);

            if (!freshUser) {
                return res.status(404).json({ message: "User not found" });
            }

            const tokenEntry = (freshUser.OTPS ?? []).find((entry) => entry.otpType === OTPTypeEnum.TWO_FACTOR_ENABLE);

            if (!tokenEntry) {
                return res.status(400).json({ message: "No pending 2FA enable request" });
            }

            if (tokenEntry.expiresAt && tokenEntry.expiresAt.getTime() < Date.now()) {
                await this.userRepo.updateById(userId, {
                    $pull: { OTPS: { otpType: OTPTypeEnum.TWO_FACTOR_ENABLE } },
                } as UpdateQuery<IUser>);
                return res.status(400).json({ message: "OTP expired. Please request a new one." });
            }

            const isValidOtp = comparerHash(otp, tokenEntry.value);

            if (!isValidOtp) {
                return res.status(400).json({ message: "Invalid OTP code" });
            }

            await this.userRepo.updateById(userId, {
                isTwoFactorEnabled: true,
                twoFactorVerifiedAt: new Date(),
                $pull: { OTPS: { otpType: OTPTypeEnum.TWO_FACTOR_ENABLE } },
                twoFactorPending: false,
            } as UpdateQuery<IUser>);

            return res.status(200).json({ message: "Two-factor authentication enabled successfully" });
        } catch (error) {
            return next(error);
        }
    };
}

export default new ProfileService();
