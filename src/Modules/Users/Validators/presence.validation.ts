import * as zod from "zod";

const { z } = zod;

const objectIdRegex = /^[a-f\d]{24}$/i;

export const userIdSchema = z.object({
    userId: z.string().regex(objectIdRegex, "Invalid user identifier"),
});

export const typingSchema = z.object({
    userId: z.string().regex(objectIdRegex, "Invalid user identifier"),
    targetUserId: z.string().regex(objectIdRegex, "Invalid target user identifier"),
});
