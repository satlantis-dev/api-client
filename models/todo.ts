/** A kind of pending action on the current user's to-do list (GET /secure/user/todos). */
export type UserTodoType =
    // Review queues on what the user manages
    | "event_registration_requests"
    | "calendar_event_submissions"
    | "community_membership_requests"
    | "community_offline_payments"
    // Invitations the user hasn't answered
    | "event_invitation"
    | "event_cohost_invitation"
    | "event_speaker_invitation"
    | "calendar_invitation"
    | "community_admin_invitation"
    | "community_membership_invitation";

export type UserTodoTargetType = "event" | "calendar" | "community";

/** One to-do row: a pending action grouped per target (e.g. 3 registration requests for one event). */
export type UserTodo = {
    type: UserTodoType;
    /** Number of pending items in this group; always 1 for invitations. */
    count: number;
    targetType: UserTodoTargetType;
    targetId: number;
    targetName: string;
    targetImage?: string;
    /** When the newest pending item in this group was created (ISO date). */
    latestAt: string;
};

export type UserTodos = {
    /** Sum of the items' counts. */
    total: number;
    /** Sorted newest first. */
    items: UserTodo[];
};
