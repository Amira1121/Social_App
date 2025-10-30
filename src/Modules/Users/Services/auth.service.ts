import type { NextFunction, Request, Response } from "express";
import type { IUser } from "../../../Common/Interface/user.interface.ts";
import { UserRepository } from "../../../DB/Repositories/user.repository.ts";
import { UserModel } from "../../../DB/Models/user.model.ts";
import {encrypt,generateHash, comparerHash, generateToken} from "../../../Utils/index.ts";
import {localEmitter} from "../../../Utils/index.ts";
import { OTPTypeEnum } from "../../../Common/Enums/user.enum.ts";
import type { HydratedDocument, UpdateQuery } from "mongoose";
import { randomUUID } from "crypto";

class AuthService{

    private userRepo:UserRepository=new UserRepository(UserModel);

    private sanitizeUser(user: HydratedDocument<IUser> | IUser) {
        const userDocument = user as HydratedDocument<IUser>;
        const serialized = typeof userDocument.toObject === "function"
            ? userDocument.toObject()
            : JSON.parse(JSON.stringify(user));
        const serializedWithId = serialized as { _id?: unknown } & Record<string, unknown>;
        if (serializedWithId._id !== undefined) {
            serializedWithId._id = String(serializedWithId._id);
        }
        delete (serializedWithId as { password?: unknown }).password;
        return serializedWithId as Omit<IUser, "password"> & { _id: string };
    }

    private getJwtSecrets() {
        const accessSecret =
            process.env.JWT_ACCESS_SECRET ??
            process.env.JWT_SECRET ??
            process.env.ENCRYPTION_SECRET_KEY;

        const refreshSecret =
            process.env.JWT_REFRESH_SECRET ??
            process.env.JWT_SECRET ??
            process.env.ENCRYPTION_SECRET_KEY;

        if (!accessSecret || !refreshSecret) {
            return null;
        }

        return { accessSecret, refreshSecret };
    }

    private buildTokens(serializedUser: Omit<IUser, "password"> & { _id: string }) {
        const secrets = this.getJwtSecrets();
        if (!secrets) {
            return null;
        }

        const payload = {
            id: serializedUser._id,
            email: serializedUser.email,
            provider: serializedUser.provider,
            role: serializedUser.role,
        };

        const accessToken = generateToken(payload, secrets.accessSecret, {
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
            jwtid: randomUUID(),
        });

        const refreshToken = generateToken(payload, secrets.refreshSecret, {
            expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
            jwtid: randomUUID(),
        });

        return { accessToken, refreshToken };
    }

    private async queueTwoFactorOtp(user: HydratedDocument<IUser>, otpType: OTPTypeEnum) {
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const hashedOtp = generateHash(otp);

        await this.userRepo.updateById(String(user._id), {
            $pull: { OTPS: { otpType } },
        } as UpdateQuery<IUser>);

        await this.userRepo.updateById(String(user._id), {
            $push: {
                OTPS: {
                    value: hashedOtp,
                    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
                    otpType,
                },
            },
        } as UpdateQuery<IUser>);

        localEmitter.emit("sendEmail", {
            to: user.email,
            subject: otpType === OTPTypeEnum.TWO_FACTOR_LOGIN ? "Confirm your login" : "Verify your action",
            content: `Your verification code is ${otp}`,
        });
    }

     signUp=async(req:Request,res:Response,next:NextFunction)=>{
        const {firstName,lastName,email,password,role,gender,DOB,phoneNumber}=req.body;

        const isExistUser=await this.userRepo.findOneDocument({email},"email");

        if(isExistUser){return res.status(400).json({message:"User already exists",data:{invalidEmail:email}})}

        //  Encrypt phone number
        const encryptedPhoneNumber=encrypt(phoneNumber as string);
        
        // hash password
        const hashedPassword=generateHash(password as string);

        // send OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        localEmitter.emit("sendEmail",{
            to:email,
            subject:"Verify your email",
            content:`Your OTP is ${otp}`,
        });
        const confirmationOTP={
            value:generateHash(otp),
            expiresAt:new Date(Date.now()+60*60*1000),
            otpType:OTPTypeEnum.CONFIRMATION
        };

        const user=await this.userRepo.createnewDocument({
            firstName,lastName,email,password:hashedPassword,role,gender,DOB,phoneNumber:encryptedPhoneNumber,OTPS:[confirmationOTP]
        });

        return res.status(201).json({message:"User created successfully",data:{user}});

     } 

     signIn=async(req:Request,res:Response,next:NextFunction)=>{
        const {email,password}=req.body;

        if(!email || !password){
            return res.status(400).json({message:"Email and password are required"});
        }

        const user=await this.userRepo.findOneDocument({email});

        if(!user){
            return res.status(400).json({message:"Invalid credentials"});
        }

        const isPasswordMatched=comparerHash(password as string,user.password);

        if(!isPasswordMatched){
            return res.status(400).json({message:"Invalid credentials"});
        }

        const userDocument = user as unknown as HydratedDocument<IUser>;

        if (userDocument.isTwoFactorEnabled) {
            await this.queueTwoFactorOtp(userDocument, OTPTypeEnum.TWO_FACTOR_LOGIN);
            await this.userRepo.updateById(String(userDocument._id), {
                twoFactorPending: true,
            } as UpdateQuery<IUser>);
            return res.status(200).json({
                message: "Two-factor authentication required. OTP sent to your email.",
                data: {
                    twoFactorRequired: true,
                    email: userDocument.email,
                },
            });
        }

        const serializedUser = this.sanitizeUser(userDocument);

        const tokens = this.buildTokens(serializedUser);

        if (!tokens) {
            return res.status(500).json({ message: "Missing JWT secrets in server configuration" });
        }

        return res.status(200).json({
            message:"User signed in successfully",
            data:{
                user:serializedUser,
                tokens
            }
        });

     }

     confirmTwoFactorLogin = async (req:Request,res:Response,next:NextFunction)=>{
        const { email, otp } = req.body as { email: string; otp: string };

        try {
            const user = await this.userRepo.findOneDocument({ email });

            if (!user || !user.isTwoFactorEnabled) {
                return res.status(400).json({ message: "Two-factor authentication is not enabled for this user" });
            }

            const userDocument = user as unknown as HydratedDocument<IUser>;

            const otpEntry = (userDocument.OTPS ?? []).find((entry) => entry.otpType === OTPTypeEnum.TWO_FACTOR_LOGIN);

            if (!otpEntry) {
                return res.status(400).json({ message: "No pending login confirmation found" });
            }

            if (otpEntry.expiresAt && otpEntry.expiresAt.getTime() < Date.now()) {
                await this.userRepo.updateById(String(userDocument._id), {
                    $pull: { OTPS: { otpType: OTPTypeEnum.TWO_FACTOR_LOGIN } },
                } as UpdateQuery<IUser>);
                return res.status(400).json({ message: "OTP expired. Please sign in again." });
            }

            const isValidOtp = comparerHash(otp, otpEntry.value);

            if (!isValidOtp) {
                return res.status(400).json({ message: "Invalid OTP code" });
            }

            await this.userRepo.updateById(String(userDocument._id), {
                twoFactorVerifiedAt: new Date(),
                $pull: { OTPS: { otpType: OTPTypeEnum.TWO_FACTOR_LOGIN } },
                twoFactorPending: false,
            } as UpdateQuery<IUser>);

            const serializedUser = this.sanitizeUser(userDocument);
            const tokens = this.buildTokens(serializedUser);

            if (!tokens) {
                return res.status(500).json({ message: "Missing JWT secrets in server configuration" });
            }

            return res.status(200).json({
                message: "Login confirmed successfully",
                data: {
                    user: serializedUser,
                    tokens,
                },
            });
        } catch (error) {
            return next(error);
        }
     }
}

export default new AuthService();
