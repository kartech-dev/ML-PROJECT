import { Request, Response, NextFunction } from 'express';

const ADMIN_ROLES = ['System Manager', 'Administrator'];

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthenticated' });
    return;
  }

  const hasAdminRole = req.user.roles.some((r) => ADMIN_ROLES.includes(r));
  if (!hasAdminRole) {
    res.status(403).json({ error: 'Insufficient permissions. Requires: System Manager' });
    return;
  }

  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }

    const hasRole = roles.some((r) => req.user!.roles.includes(r));
    if (!hasRole) {
      res.status(403).json({ error: `Insufficient permissions. Required: ${roles.join(' or ')}` });
      return;
    }

    next();
  };
}
