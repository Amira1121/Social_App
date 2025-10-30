import type { Request, Response, NextFunction, RequestHandler } from "express";
import * as zod from "zod";

const { ZodError } = zod;
type ZodSchema<T> = zod.ZodSchema<T>;

type RequestLocation = "body" | "params" | "query";

export const validate =
    <T>(schema: ZodSchema<T>, location: RequestLocation = "body"): RequestHandler =>
    (req: Request, res: Response, next: NextFunction) => {
        try {
            const parsed = schema.parse(req[location]);
            (req as Record<RequestLocation, unknown>)[location] = parsed;
            return next();
        } catch (error) {
            if (error instanceof ZodError) {
                const firstIssue = error.issues[0];
                return res.status(400).json({
                    message: firstIssue?.message ?? "Validation error",
                    errors: error.issues,
                });
            }
            return next(error);
        }
    };
