import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env, getDb, toObjectId } from "../config";
import { UnauthorizedError, ForbiddenError } from "../utils/errors";

export interface JwtPayload {
  userId: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        identifier: string;
        name: string;
        role: string;
        status: string;
      };
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing or invalid authorization header");
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

    const db = getDb();
    db.collection("users")
      .findOne({ _id: toObjectId(decoded.userId) })
      .then((user) => {
        if (!user) return next(new UnauthorizedError("User not found"));
        if (user.status === "PENDING") return next(new ForbiddenError("Account is pending approval"));
        if (user.status === "SUSPENDED") return next(new ForbiddenError("Account is suspended"));
        req.user = {
          id: user._id.toString(),
          identifier: user.identifier,
          name: user.name,
          role: user.role,
          status: user.status,
        };
        next();
      })
      .catch(next);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new UnauthorizedError("Invalid token"));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError("Token expired"));
    } else {
      next(error);
    }
  }
}
