import type { PublicAccount } from "./account.ts";
import type { AnnouncementDeliveryStatus } from "./calendar.ts";

/** Kinds of answer a survey question takes. */
export type SurveyQuestionType =
    | "rating" // 1 to 5
    | "short_text"
    | "long_text"
    | "single_choice"
    | "multiple_choice";

/** How a rating question shows its scores, best first: 5 to 1, or 🤩 🙂 😕 😞 😡. */
export type SurveyRatingStyle = "numbers" | "emojis";

/** One question of an event survey. `id` is stable: answers refer to it. */
export interface SurveyQuestion {
    /** Leave empty on new questions: the api assigns one. */
    id: string;
    label: string;
    type: SurveyQuestionType;
    required: boolean;
    /** Choice questions only. */
    options?: string[];
    /** Rating questions only; missing means numbers. */
    style?: SurveyRatingStyle;
}

/** A number for rating, a string for text and single choice, a list for multiple choice. */
export type SurveyAnswerValue = number | string | string[];

export interface SurveyAnswer {
    questionId: string;
    value: SurveyAnswerValue;
}

/** draft: questions editable. sending: a send is running. sent: sent at least once, questions locked. */
export type SurveyStatus = "draft" | "sending" | "sent";

export interface CalendarEventSurvey {
    id: number;
    calendarEventId: number;
    createdById: number;
    title: string;
    intro: string;
    questions: SurveyQuestion[];
    status: SurveyStatus;
    /** First send. */
    sentAt?: string;
    /** Set while the survey is closed to answers. */
    closedAt?: string;
    createdAt: string;
    updatedAt: string;
}

/** A survey as listed in Manage Event. */
export interface CalendarEventSurveySummary extends CalendarEventSurvey {
    /** Guests it was sent to. */
    recipientCount: number;
    /** Of them, guests who answered. */
    responseCount: number;
}

/** Email status of a survey recipient: "pending" until the send reaches them. */
export type SurveyEmailStatus = AnnouncementDeliveryStatus | "pending";

/** One guest a survey was sent to. */
export interface CalendarEventSurveyResultRow {
    account: PublicAccount;
    /** Ticket types of the guest's active and used tickets for the event. */
    ticketTypeIds: number[];
    email?: string;
    emailStatus: SurveyEmailStatus;
    statusReason?: string;
    sentAt?: string;
    deliveredAt?: string;
    openedAt?: string;
    /** Final once respondedAt is set. Before that, ratings the guest picked from the email (a partial answer), or empty. */
    answers: SurveyAnswer[];
    respondedAt?: string;
}

export interface CalendarEventSurveyResults {
    survey: CalendarEventSurvey;
    recipients: CalendarEventSurveyResultRow[];
}

export type PublicSurveyState = "open" | "answered" | "closed";

/** What a guest's personal survey link shows. */
export interface PublicEventSurvey {
    eventId: number;
    eventTitle: string;
    eventImage?: string;
    /** Path of the event page in the web app. */
    eventUrl: string;
    eventStart: string;
    /** The guest's name, shown with the notice that answers are named. */
    guestName: string;
    title: string;
    intro: string;
    questions: SurveyQuestion[];
    state: PublicSurveyState;
    /** The guest's own answers: final once answered, otherwise ratings picked from the email. */
    answers?: SurveyAnswer[];
    respondedAt?: string;
    /** The page title leaves out Satlantis' name: the event is on the calendar of a Pro owner's community. */
    brandedPages?: boolean;
}

/** Body of creating or editing a survey draft. */
export interface CalendarEventSurveyInput {
    title: string;
    intro: string;
    questions: SurveyQuestion[];
}
