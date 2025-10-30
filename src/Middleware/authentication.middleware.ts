import type { NextFunction, Request, Response } from "express";
import { verifyToken, type JwtPayload } from "../Utils/index.ts";
import type { IUser } from "../Common/Interface/user.interface.ts";
import { UserModel } from "../DB/Models/user.model.ts";
import { UserRepository } from "../DB/Repositories/user.repository.ts";

export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}

const userRepo = new UserRepository(UserModel);

const resolveSecret = (): string | undefined => {
    return (
        process.env.JWT_ACCESS_SECRET ??
        process.env.JWT_SECRET ??
        process.env.ENCRYPTION_SECRET_KEY
    );
};

const extractToken = (authorization?: string | string[]): string | null => {
    if (!authorization) {
        return null;
    }

    const header = Array.isArray(authorization) ? authorization[0] : authorization;
    if (!header) {
        return null;
    }

    const [scheme, token] = header.trim().split(/\s+/);
    if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
        return null;
    }

    return token;
};

const resolveUserId = (payload: JwtPayload): string | undefined => {
    if (typeof payload._id === "string") {
        return payload._id;
    }
    if (typeof payload.id === "string") {
        return payload.id;
    }
    return undefined;
};

export const authentication = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const token = extractToken(req.headers.authorization);

    if (!token) {
        res.status(401).json({ message: "Please login first" });
        return;
    }

    const secret = resolveSecret();

    if (!secret) {
        res.status(500).json({ message: "Server token configuration missing" });
        return;
    }

    let payload: JwtPayload;
    try {
        payload = verifyToken(token, secret);
    } catch {
        res.status(401).json({ message: "Invalid or expired token" });
        return;
    }

    const userId = resolveUserId(payload);

    if (!userId) {
        res.status(401).json({ message: "Invalid token payload" });
        return;
    }

    const user = await userRepo.findOneDocument({ _id: userId });

    if (!user) {
        res.status(401).json({ message: "User not found" });
        return;
    }

    req.user = user;
    (res.locals as Record<string, unknown>).currentUser = user;
    next();
};
