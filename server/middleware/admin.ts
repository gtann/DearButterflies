import { Request, Response, NextFunction } from 'express';

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  // Check if the user has admin privileges
  if (!req.user?.isAdmin) {
    return res.status(403).json({ message: 'Forbidden - Admin access required' });
  }

  next();
}