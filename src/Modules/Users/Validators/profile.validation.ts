import { GenderEnum } from "../../../Common/index.ts";

import * as zod from "zod";

const { z } = zod;

const objectIdRegex = /^[a-f\d]{24}$/i;

export const updatePasswordSchema = z.object({
    currentPassword: z.string().min(6, "Current password is required"),
    newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export const updateBasicInfoSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters").optional(),
    lastName: z.string().min(2, "Last name must be at least 2 characters").optional(),
    DOB: z
        .string()
        .refine((value) => !value || !Number.isNaN(Date.parse(value)), "DOB must be a valid date")
        .optional(),
    gender: z.enum([GenderEnum.MALE, GenderEnum.FEMALE, GenderEnum.OTHER]).optional(),
    phoneNumber: z.string().min(7, "Phone number must be at least 7 digits").max(20, "Phone number is too long").optional(),
    profilePicture: z.string().optional(),
    coverPicture: z.string().optional(),
    statusMessage: z.string().max(280, "Status message must be 280 characters or less").optional(),
    tags: z.array(z.string().min(1, "Tag cannot be empty")).optional(),
});

export const updateEmailSchema = z.object({
    newEmail: z.string().email("Invalid email address"),
});

export const targetUserSchema = z.object({
    targetUserId: z
        .string()
        .regex(objectIdRegex, "targetUserId must be a valid identifier"),
});

export const sendEmailByTagsSchema = z.object({
    tags: z.array(z.string().min(1, "Tag cannot be empty")).min(1, "At least one tag is required"),
    subject: z.string().min(3, "Subject must be at least 3 characters"),
    content: z.string().min(3, "Email content must be at least 3 characters"),
});

export const twoFactorConfirmSchema = z.object({
    otp: z.string().regex(/^\d{6}$/, "OTP must be a 6 digit code"),
});

export const twoFactorLoginConfirmSchema = z.object({
    email: z.string().email("Invalid email address"),
    otp: z.string().regex(/^\d{6}$/, "OTP must be a 6 digit code"),
});
