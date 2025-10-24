
const USER_MEMBER_STATUS = {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE',
    SUSPENDED: 'SUSPENDED'
} as const;

export type UserMemberStatusType = typeof USER_MEMBER_STATUS[keyof typeof USER_MEMBER_STATUS];

export { USER_MEMBER_STATUS }