// Server-side only module - do not import in client components
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("permissions");

// Prevent client-side usage
if (typeof window !== 'undefined') {
  throw new Error('permissions.ts should only be used on the server side');
}

// Permission matrix for different roles
export const ROLE_PERMISSIONS = {
  FOUNDER: {
    // Content Moderation
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    
    // User Management
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: true,
    banUsers: true,
    
    // System Administration
    viewAnalytics: true,
    manageSettings: true,
    accessLogs: true,
    purgeData: true,
    
    // Role Management
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: true,
    
    // Special permissions
    canPromoteTo: ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'],
    canDemoteFrom: ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'],
    hierarchyLevel: 5
  },
  SUPER_ADMIN: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: true,
    banUsers: true,
    viewAnalytics: true,
    manageSettings: true,
    accessLogs: true,
    purgeData: true,
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: true,
    canPromoteTo: ['ADMIN', 'MODERATOR'],
    canDemoteFrom: ['ADMIN', 'MODERATOR'],
    hierarchyLevel: 4
  },
  SUPER: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: true,
    banUsers: true,
    viewAnalytics: true,
    manageSettings: true,
    accessLogs: true,
    purgeData: true,
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: true,
    canPromoteTo: ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'],
    canDemoteFrom: ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'],
    hierarchyLevel: 4
  },
  ADMIN: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: false,
    banUsers: true,
    viewAnalytics: true,
    manageSettings: false,
    accessLogs: true,
    purgeData: false,
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: false,
    canPromoteTo: ['MODERATOR'],
    canDemoteFrom: ['MODERATOR'],
    hierarchyLevel: 3
  },
  MODERATOR: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: false,
    promoteUsers: false,
    demoteUsers: false,
    banUsers: false,
    viewAnalytics: false,
    manageSettings: false,
    accessLogs: false,
    purgeData: false,
    inviteUsers: false,
    voteOnInvitations: false,
    manageRoles: false,
    canPromoteTo: [],
    canDemoteFrom: [],
    hierarchyLevel: 2
  },
  CREATOR: {
    moderateContent: false,
    approveContent: false,
    rejectContent: false,
    escalateContent: false,
    viewUsers: false,
    promoteUsers: false,
    demoteUsers: false,
    banUsers: false,
    viewAnalytics: false,
    manageSettings: false,
    accessLogs: false,
    purgeData: false,
    inviteUsers: false,
    voteOnInvitations: false,
    manageRoles: false,
    canPromoteTo: [],
    canDemoteFrom: [],
    hierarchyLevel: 1
  },
  BUYER: {
    moderateContent: false,
    approveContent: false,
    rejectContent: false,
    escalateContent: false,
    viewUsers: false,
    promoteUsers: false,
    demoteUsers: false,
    banUsers: false,
    viewAnalytics: false,
    manageSettings: false,
    accessLogs: false,
    purgeData: false,
    inviteUsers: false,
    voteOnInvitations: false,
    manageRoles: false,
    canPromoteTo: [],
    canDemoteFrom: [],
    hierarchyLevel: 0
  }
} as const;

export type Role = keyof typeof ROLE_PERMISSIONS;
export type Permission = keyof typeof ROLE_PERMISSIONS.FOUNDER;

export interface AccessControlOptions {
  requiredRole?: Role;
  requiredPermissions?: Permission[];
  allowSelf?: boolean;
  allowHigher?: boolean;
  targetUserId?: string;
}

/**
 * Check if a user has the required permissions
 */
export async function checkAccess(
  userId: string,
  options: AccessControlOptions
): Promise<{ hasAccess: boolean; reason?: string }> {
  try {
    const userRole = await getUserRole(userId);
    const permissions = ROLE_PERMISSIONS[userRole as Role];

    if (!permissions) {
      return { hasAccess: false, reason: "Invalid user role" };
    }

    // Check if user has required role
    if (options.requiredRole) {
      const userLevel = permissions.hierarchyLevel;
      const requiredLevel = ROLE_PERMISSIONS[options.requiredRole].hierarchyLevel;

      if (options.allowHigher && userLevel >= requiredLevel) {
        return { hasAccess: true };
      } else if (!options.allowHigher && userLevel === requiredLevel) {
        return { hasAccess: true };
      } else {
        return { hasAccess: false, reason: `Requires ${options.requiredRole} role` };
      }
    }

    // Check if user has required permissions
    if (options.requiredPermissions) {
      for (const permission of options.requiredPermissions) {
        if (!permissions[permission]) {
          return { hasAccess: false, reason: `Missing permission: ${permission}` };
        }
      }
    }

    // Check if user can access their own data
    if (options.allowSelf && options.targetUserId === userId) {
      return { hasAccess: true };
    }

    return { hasAccess: true };
  } catch (error) {
    log.error("check_access_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return { hasAccess: false, reason: "Permission check failed" };
  }
}

/**
 * Check if a user can promote another user to a specific role
 */
export async function canPromoteTo(
  userId: string,
  targetRole: Role
): Promise<{ canPromote: boolean; reason?: string }> {
  try {
    const userRole = await getUserRole(userId);
    const permissions = ROLE_PERMISSIONS[userRole as Role];

    if (!permissions) {
      return { canPromote: false, reason: "Invalid user role" };
    }

    if (!(permissions.canPromoteTo as readonly Role[]).includes(targetRole)) {
      return { canPromote: false, reason: `Cannot promote to ${targetRole}` };
    }

    return { canPromote: true };
  } catch (error) {
    log.error("can_promote_check_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return { canPromote: false, reason: "Promotion check failed" };
  }
}

/**
 * Check if a user can demote another user from a specific role
 */
export async function canDemoteFrom(
  userId: string,
  currentRole: Role
): Promise<{ canDemote: boolean; reason?: string }> {
  try {
    const userRole = await getUserRole(userId);
    const permissions = ROLE_PERMISSIONS[userRole as Role];

    if (!permissions) {
      return { canDemote: false, reason: "Invalid user role" };
    }

    if (!(permissions.canDemoteFrom as readonly Role[]).includes(currentRole)) {
      return { canDemote: false, reason: `Cannot demote from ${currentRole}` };
    }

    return { canDemote: true };
  } catch (error) {
    log.error("can_demote_check_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return { canDemote: false, reason: "Demotion check failed" };
  }
}

/**
 * Get user permissions for frontend use
 */
export async function getUserPermissions(userId: string): Promise<typeof ROLE_PERMISSIONS.FOUNDER | null> {
  try {
    const userRole = await getUserRole(userId);
    return ROLE_PERMISSIONS[userRole as Role] as any || null;
  } catch (error) {
    log.error("get_permissions_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}

/**
 * Check if user has admin privileges
 */
export async function isAdmin(userId: string): Promise<boolean> {
  try {
    const userRole = await getUserRole(userId);
    return ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(userRole);
  } catch (error) {
    log.error("is_admin_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return false;
  }
}

/**
 * Check if user has super admin privileges
 */
export async function isSuperAdmin(userId: string): Promise<boolean> {
  try {
    const userRole = await getUserRole(userId);
    return ['FOUNDER', 'SUPER_ADMIN'].includes(userRole);
  } catch (error) {
    log.error("is_super_admin_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return false;
  }
}

/**
 * Get role hierarchy level
 */
export function getRoleLevel(role: Role): number {
  return ROLE_PERMISSIONS[role].hierarchyLevel;
}

/**
 * Check if one role is higher than another
 */
export function isRoleHigher(role1: Role, role2: Role): boolean {
  return getRoleLevel(role1) > getRoleLevel(role2);
}

/**
 * Get all roles that a user can promote to
 */
export async function getPromotableRoles(userId: string): Promise<Role[]> {
  try {
    const userRole = await getUserRole(userId);
    const permissions = ROLE_PERMISSIONS[userRole as Role];
    return (permissions?.canPromoteTo as unknown as Role[]) || [];
  } catch (error) {
    log.error("get_promotable_roles_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return [];
  }
}

/**
 * Get all roles that a user can demote from
 */
export async function getDemotableRoles(userId: string): Promise<Role[]> {
  try {
    const userRole = await getUserRole(userId);
    const permissions = ROLE_PERMISSIONS[userRole as Role];
    return (permissions?.canDemoteFrom as unknown as Role[]) || [];
  } catch (error) {
    log.error("get_demotable_roles_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    return [];
  }
}
