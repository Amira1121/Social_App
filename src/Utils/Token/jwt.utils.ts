import jwt, { type SignOptions, type VerifyOptions } from "jsonwebtoken";

export type JwtPayload = Record<string, unknown>;

export const generateToken = (
  payload: JwtPayload,
  secret: string,
  options: SignOptions = {}
): string => {
  if (!secret) {
    throw new Error("JWT secret is missing");
  }

  return jwt.sign(payload, secret, options);
};

export const verifyToken = (
  token: string,
  secret: string,
  options: VerifyOptions = {}
): JwtPayload => {
  if (!secret) {
    throw new Error("JWT secret is missing");
  }

  const decoded = jwt.verify(token, secret, options);

  if (typeof decoded === "string") {
    return { token: decoded };
  }

  return decoded as JwtPayload;
};
