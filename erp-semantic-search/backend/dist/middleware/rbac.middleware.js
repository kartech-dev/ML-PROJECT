"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = requireAdmin;
exports.requireRole = requireRole;
const ADMIN_ROLES = ['System Manager', 'Administrator'];
function requireAdmin(req, res, next) {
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
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ error: 'Unauthenticated' });
            return;
        }
        const hasRole = roles.some((r) => req.user.roles.includes(r));
        if (!hasRole) {
            res.status(403).json({ error: `Insufficient permissions. Required: ${roles.join(' or ')}` });
            return;
        }
        next();
    };
}
//# sourceMappingURL=rbac.middleware.js.map