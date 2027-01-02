import type { CalendarEventAutoFollow } from "./models/calendar.ts";
import {
    type Encrypter,
    type NostrEvent,
    NostrKind,
    NoteID,
    prepareEncryptedNostrEvent,
    prepareNostrEvent,
    PublicKey,
    type RelayResponse_REQ_Message,
    type Signer,
    SingleRelayConnection,
    type Tag,
    verifyEvent,
} from "@blowater/nostr-sdk";

import {
    checkUsernameAvailabilityInSatlantis,
    createAccount,
    getAccount,
    getAccountActivities,
    getAccountById,
    getAccountCalendarEvents,
    getAccountDTO,
    getAccountFollowers,
    getAccountFollowings,
    getAllUserEvents,
    getEventsByAccount,
    initiatePasswordReset,
    login,
    resetPassword,
    sendEventSignup,
    sendOTP,
    verifyEmail,
    verifyOTP,
} from "./api/account.ts";
import { getIpInfo } from "./api/ip.ts";
import {
    createEventSurvey,
    deleteEventSurvey,
    getEventSurveyResults,
    getEventSurveys,
    sendEventSurvey,
    sendEventSurveyPreview,
    setEventSurveyClosed,
    updateEventSurvey,
} from "./api/secure/survey.ts";
import {
    getPublicEventSurvey,
    savePublicEventSurveyRating,
    submitPublicEventSurveyResponse,
} from "./api/survey.ts";
import { getEventInvitation, getEventInvitations } from "./api/secure/invitation.ts";
import {
    getAccountRolesForLocation,
    getLocation,
    getLocationByGoogleId,
    getLocationGalleryImages,
    getLocationLinks,
    getLocationOwner,
    getLocationsByPlaceID,
    getLocationsByPlaceIDRandomized,
    getLocationsWithinBoundingBox,
    getLocationTags,
    getLocationTagsByPlaceID,
    getLocationTagsV2,
    getNearbyLocations,
    getSimilarLocations,
    suggestLocation,
    updateLocation,
} from "./api/location.ts";
import { authApple, authGoogle, authWhop, loginNostr } from "./api/login.ts";
import {
    buildGlobalFeed,
    getNote,
    getNoteByNostrId,
    getNoteCommentsById,
    getNoteReactionsById,
    getNotes,
    getNotesOfPubkey,
    NoteType,
} from "./api/note.ts";
import { getAccountPlaceRoles } from "./api/people.ts";
import {
    getAllPlaceRegionCountryNames,
    getCalendarEventTypes,
    getNearbyDestinations,
    getPlace,
    getPlaceById,
    getPlaceByOsmRef,
    getPlaceCalendarEvents,
    getPlaceCategoryScores,
    getPlaceChats,
    getPlaceEvent,
    getPlaceGalleryImages,
    getPlaceMetrics,
    getPlaceNames,
    getPlaceNotes,
    getPlaces,
    getPlacesMinimal,
    getRegion,
    suggestDestination,
} from "./api/place.ts";
import {
    addAccountRole,
    blacklistAccount,
    blockAccount,
    canEditCalendar,
    checkBlockStatus,
    deleteAccount,
    followTierZeroPlaces,
    getAccountPrivateKey,
    getAccountsBySearch,
    getBlacklistedAccounts,
    getBlockedAccounts,
    getFollowedByAccounts,
    getMutedAccounts,
    getTicketAppleWalletData,
    getTicketGoogleWalletData,
    getUserAccount,
    getUserActivities,
    getUserFollowers,
    getUserTodos,
    muteAccount,
    removeAccountRole,
    reportContent,
    resendEmailVerification,
    saveDeviceInfo,
    setEmailAndSendOTP,
    unblacklistAccount,
    unblockAccount,
    unmuteAccount,
    updateAccount,
    updateAccountEmail,
    updateAccountFollowingList,
    updateAdditionalPictures,
} from "./api/secure/account.ts";
import { getCommunityBanners, getSystemBanners, getSystemVersion } from "./api/system.ts";
import {
    cancelScheduledPlanChange,
    confirmPlanCardSetup,
    createPlan,
    getPlanPaymentStatus,
    getPlans,
    getUserPlan,
    getUserPlanUsage,
    modifyPlanSubscription,
    previewPlanCoupon,
    startPlanCardSetup,
    startPlanLightningInvoice,
    startPlanOnchainPayment,
    subscribeToPlan,
    updatePlan,
} from "./api/premium.ts";
import {
    adminUpdatePlace,
    deletePlaceGalleryImage,
    deletePlaces,
    getPlaceUsage,
    postPlaceGalleryImage,
    setPlacesActive,
    updatePlace,
} from "./api/secure/place.ts";
import { deleteNote, postNote, postReaction, recordNotesAsSeen } from "./api/secure/note.ts";
import { getNotifications } from "./api/secure/notification.ts";
import { presign } from "./api/secure/presign.ts";
import { ApiError, generateUUID, newURL } from "./helpers/_helper.ts";
import { addressLookup, getCoordinatesByAddress, getCoordinatesByGoogleId } from "./api/address.ts";
import { signEvent } from "./api/nostr_event.ts";
import {
    createInterests,
    getAccountInterests,
    getInterestImages,
    getInterests,
    getRecommendedFollows,
    searchInterestImages,
} from "./api/secure/interests.ts";
import {
    acceptInvitationToCalendar,
    addEventToCalendar,
    approveEventSubmission,
    createCalendar,
    createCalendarEventDraft,
    createEventInCalendar,
    declineEventSubmission,
    declineInvitationToCalendar,
    deleteAnnouncement,
    deleteCalendar,
    deleteCalendarEventDraft,
    deleteCalendarEventNote,
    deletePlaceCalendarEvent,
    deletePlaceCalendarEventById,
    downloadCalendarEventAttendees,
    downloadCalendarEventIcsFile,
    editCalendar,
    getAccountCalendarSubscriptions,
    GetAccountEventsFromCalendar,
    GetAccountPaymentsFromCalendar,
    getAccountRolesForCalendar,
    getAnnouncement,
    getAnnouncementDeliveries,
    getCalendarByID,
    getCalendarEventCohosts,
    getCalendarEventDraftById,
    getCalendarEventDrafts,
    getCalendarEventNostrDraft,
    getCalendarEventSpeakers,
    getCalendarsByAccount,
    getCalendarsRandomized,
    getCalendarSubscribers,
    getEventById,
    getEventInCalendarSettings,
    getEventsFromCalendar,
    getEventsFromCalendarPaginated,
    getEventSubmissions,
    getFeaturedCalendars,
    getNearbyCalendars,
    getNewestCalendars,
    getPopularCalendars,
    getRecommendedCalendars,
    getUserCalendars,
    getUserCalendarSubscriptions,
    GetUserEventsFromCalendar,
    GetUserPaymentsFromCalendar,
    hideAttendeesCalendarEvent,
    hideLocationCalendarEvent,
    importEventFromUrl,
    inviteContributorToCalendar,
    inviteSpeakersToCalendarEvent,
    isSubscribedToCalendar,
    markCalendarAsFeatured,
    orderCalendarEventSpeakers,
    postCalendarEventAnnouncementV2,
    postCalendarEventNote,
    postCalendarEventRSVP,
    postEventDiscussionReaction,
    postPlaceCalendarEvent,
    putAnnouncementContent as putAnnouncementContent,
    putCalendarEventNostrVersion,
    putCalendarEventOwner,
    putEventDiscussionNote,
    putUpdateCalendarEvent,
    relistCalendarEvent,
    removeCalendarEventCohost,
    removeCohostFromCalendarEvent,
    removeContributorFromCalendar,
    removeEventFromCalendar,
    removeSpeakerFromCalendarEvent,
    republishAnnouncement,
    respondCalendarEventCohostInvitation,
    respondCalendarEventSpeakerInvitation,
    searchAccountViaEmail,
    searchCalendars,
    sendAnnouncementPreview,
    sendCohostEmailInviteToCalendarEvent,
    setAnnouncementDiscussion,
    setEventBackgroundTexture,
    setEventFontStyle,
    setEventSpeakersTitle,
    setEventTheme,
    setOfficialCalendarToEvent,
    submitEventToCalendar,
    subscribeToCalendar,
    unhideAttendeesCalendarEvent,
    unhideLocationCalendarEvent,
    unlistCalendarEvent,
    unmarkCalendarAsFeatured,
    unsetOfficialCalendarFromEvent,
    unsubscribeFromCalendar,
    updateCalendarEventCohostRole,
    updateCalendarEventDraft,
    updateCalendarEventSpeaker,
    updateEventInCalendar,
} from "./api/secure/calendar.ts";
import {
    type CalendarEventAddressFields,
    calendarEventAddressTags,
    type FollowingChanges,
    followPubkeys,
    getContactListsFromRelays,
    getFollowingPubkeys,
    getInterestsOf,
    parseNoteTags,
    unfollowPubkeys,
    updateFollowings,
    webAppOrigin,
    withSatlantisLink,
} from "./nostr-helpers.ts";
import { getPubkeyByNip05 } from "./api/nip5.ts";
import { safeFetch } from "./helpers/safe-fetch.ts";
import { type Account, type Kind0MetaData, normalizeKind0MetaData } from "./models/account.ts";
import { UserResolver } from "./resolvers/user.ts";
import { LocationResolver } from "./resolvers/location.ts";
import { NoteResolver } from "./resolvers/note.ts";
import type { Place } from "./models/place.ts";
import type {
    ImageCategory,
    LocationCategory,
    LocationCategoryName,
    LocationTag,
} from "./models/location.ts";
import { postAmbassadorInquiry } from "./api/secure/ambassador.ts";
import type { Interest } from "./models/interest.ts";
import { getBrands, getExchangeRate } from "./api/metric.ts";
import {
    deleteLocationGalleryImage,
    getGlobalLocations,
    getNewestPlaces,
    getRandomizedPlaces,
    getRecommendedLocations,
    getRecommendedLocationsGlobal,
    getRecommendedPlaces,
    postLocationGalleryImage,
    promoteLocationGalleryImageToBanner,
    reportLocation,
    updateLocationGalleryImage,
} from "./api/secure/location.ts";
import {
    acceptInvitationToCollection,
    addLocationToCollections,
    addViewerToCollection,
    canEditCollection,
    createCollection,
    declineInvitationToCollection,
    deleteCollection,
    editCollection,
    getAccountCollections,
    getCollectionById,
    getCollectionSaves,
    getCollectionViewers,
    getCollectors,
    getFeaturedCollections,
    getNewestCollections,
    getPopularCollections,
    getRecommendedCollections,
    getUserCollections,
    getUserCollectionsForLocation,
    importGoogleMapsCollection,
    inviteContributorToCollection,
    markCollectionAsFeatured,
    removeContributorFromCollection,
    removeLocationFromCollections,
    removeViewerFromCollection,
    saveCollection,
    searchCollections,
    unmarkCollectionAsFeatured,
    unsaveCollection,
    updateCollectionLocation,
    updateLocationCollections,
} from "./api/secure/collections.ts";
import { mapUserToDestination } from "./api/location.ts";
import {
    assignGuestAddons,
    cancelEventAddonSale,
    createDoorAddonOrder,
    createDoorTicketOrder,
    createEventAddon,
    createProduct,
    deleteEventAddon,
    deleteProduct,
    getEventAddons,
    getEventAddonSales,
    getEventProducts,
    getMyEventAddons,
    getProduct,
    getProducts,
    refundEventAddonSale,
    setEventAddonSaleFulfilled,
    updateEventAddon,
    updateProduct,
} from "./api/products.ts";

import {
    acceptRsvp,
    addTicketToRsvp,
    assignTicketToRSVP,
    cancelEventTicket,
    cancelOwnEventTicket,
    changeTicketType,
    createCalendarEventTag,
    createEventCoupon,
    createEventTicketType,
    declineRsvp,
    deleteEventCoupon,
    deleteEventTicketType,
    dismissTicketOrder,
    generateAiEventDescription,
    getAccountEventTickets,
    getCalendarEventTags,
    getEventAnalytics,
    getEventAttendees,
    getEventCalendars,
    getEventCouponByCode,
    getEventCoupons,
    getEventDetails,
    getEventDiscussionReactions,
    getEventFinancialsSummary,
    getEventFinancialsWithdrawalFeeEstimations,
    getEventFinancialsWithdrawalStatus,
    getEventPayments,
    getEventRsvps,
    getEvents,
    getEventsContacts,
    getEventTicketPaymentStatus,
    getEventTicketType,
    getEventTicketTypes,
    getEventTicketWithdrawalFee,
    getEventUserFinancialTimeline,
    getEventUserPermission,
    getFeaturedEvents,
    getLinkableCalendarsForEvent,
    getNearbyEvents,
    getNewestEvents,
    getPlanCoupons,
    getPopularEvents,
    getPublicEventRsvps,
    getPublicTicketDetails,
    getRandomizedEvents,
    getRecommendedCalendarEventTags,
    getRecommendedEvents,
    getUserEventsImages,
    inviteAttendees,
    inviteEventGuests,
    inviteEventGuestsCSV,
    markCalendarEventAsFeatured,
    payApprovalOrder,
    postEventFinancialsWithdraw,
    previewEventCoupon,
    purchaseEventTicket,
    refundEventTicket,
    refundTicketsInRsvp,
    rejectRsvp,
    removeTicketFromUser,
    saveRegistrationQuestions,
    saveRsvpConfirmationMessage,
    sendInviteAttendeesPreview,
    sendRsvpConfirmationPreview,
    switchTicketPaymentMethod,
    unmarkCalendarEventAsFeatured,
    updateEventCoupon,
    updateEventTicketStatus,
    updateEventTicketType,
    updateRsvpStatus,
} from "./api/events.ts";

import {
    checkLightningAddress,
    createContact,
    createReceiveInvoice,
    decodeInvoice,
    deleteContact,
    estimatePaymentFee,
    getContact,
    getContacts,
    getLightningContacts,
    getTransactionDetails,
    getTransactionHistory,
    getWallet,
    getWalletExchangeRate,
    type LightningContactDTO,
    type LightningContactPayload,
    sendPayment,
    updateContact,
} from "./api/secure/wallet.ts";
import {
    bulkSendEventPayment,
    createEventReceiveInvoice,
    decodeEventInvoice,
    estimateEventPaymentFee,
    getEventTransactionDetails,
    getEventTransactionHistory,
    getEventWallet,
    getEventWallets,
    sendEventPayment,
    updateEventWalletLightningAddress,
} from "./api/secure/event_wallet.ts";
import {
    createCommunityReceiveInvoice,
    decodeCommunityInvoice,
    estimateCommunityPaymentFee,
    getCommunityTransactionDetails,
    getCommunityTransactionHistory,
    getCommunityWallets,
    sendCommunityPayment,
    updateCommunityWalletLightningAddress,
} from "./api/secure/community_wallet.ts";
import { getAllThemes, getTimezoneInfo } from "./api/base.ts";
import { getVanityPathMapping } from "./api/vanity.ts";
import {
    getRefundFeeEstimation,
    getRefundStatus,
    getSingleOrderHistory,
    refundOrder,
} from "./api/secure/order.ts";

import { getPersonas, updateUserPersonas } from "./api/personas.ts";
import { getUserOnboardingProfile, setHostFlag } from "./api/secure/onboarding.ts";

import {
    connectStripeAccount,
    disconnectStripeAccount,
    getAllStripeAccounts,
    linkStripeAccountToEvent,
    setDefaultStripeAccount,
} from "./api/stripe.ts";
import { paywayFinalize, paywayStep1, paywayStep3, paywayVoidOrder } from "./api/payway.ts";
import {
    connectCommunityStripeAccount,
    getCommunityStripeStatus,
    linkStripeAccountToCommunity,
    unlinkStripeAccountFromCommunity,
} from "./api/community_stripe.ts";
import {
    acceptCommunityAdminInvitation,
    acceptCommunityMembershipRequest,
    addCommunityGalleryImage,
    addMembersToCommunity,
    addProspectsToCommunity,
    cancelCommunityMembershipRequest,
    cancelMembershipPaymentLink,
    changeCommunityCurrency,
    confirmOfflineMembershipPayment,
    createCommunity,
    createCommunityFromCalendar,
    createCommunityMembershipTier,
    createCommunityNewsletter,
    createMembershipPaymentLink,
    createMembershipSubscriptionRefund,
    declineCommunityAdminInvitation,
    deleteCommunity,
    deleteCommunityMembershipTier,
    deleteCommunityNewsletter,
    downloadCommunityMembersAndProspectsCsv,
    getAccountCommunities,
    getCommunities,
    getCommunityById,
    getCommunityCalendarEvents,
    getCommunityCoupons,
    getCommunityEvents,
    getCommunityFinancialSummary,
    getCommunityFinancialTransactions,
    getCommunityGalleryImages,
    getCommunityMember,
    getCommunityMembershipRequests,
    getCommunityMembershipTiers,
    getCommunityMemberTimeline,
    getCommunityMemberTransactions,
    getCommunityNewsletter,
    getCommunityNewsletterAudienceReach,
    getCommunityNewsletterAudienceSize,
    getCommunityNewsletterDeliveries,
    getCommunityNewsletters,
    getCommunityUserPermission,
    getCommunityWallet,
    getFeaturedCommunities,
    getMembershipSubscription,
    getMembershipSubscriptionPayments,
    getMembershipSubscriptionRefundFeeEstimation,
    getNearbyCommunities,
    getNewestCommunities,
    getNewsletterSubscription,
    getPublicCommunityAdmins,
    getUserCommunities,
    getUserCommunityMembershipPayments,
    getUserCommunityMembershipRequests,
    getUserCommunityMemberships,
    importCommunityProspectsByContacts,
    inviteCommunityAdmin,
    inviteCommunityMembers,
    inviteCommunityMembersByContacts,
    inviteCommunityMembersCSV,
    linkCalendarToCommunity,
    listBannedCommunityMembers,
    listCommunityAdmins,
    listCommunityMembers,
    listCommunityMembersAndProspects,
    listCommunityMembersMini,
    listCommunityProspects,
    markCommunityAsFeatured,
    modifyActiveMembershipSubscription,
    previewCommunityCoupon,
    previewCommunityNewsletter,
    rejectCommunityMembershipRequest,
    rejectOfflineMembershipPayment,
    removeCommunityAdmins,
    removeCommunityGalleryImage,
    removeMembersFromCommunity,
    renewPastDueMembershipSubscription,
    resubscribeToNewsletter,
    searchCommunities,
    sendCommunityNewsletter,
    setCommunityNewsletterMemberView,
    setNewsletterSubscription,
    startMembershipSubscriptionCardSetup,
    startMembershipSubscriptionLightningInvoice,
    startMembershipSubscriptionOfflinePayment,
    startMembershipSubscriptionOnchainPayment,
    submitCommunityMembershipRequest,
    submitOfflineMembershipPayment,
    transferCommunityOwnership,
    unbanCommunityMember,
    unlinkCalendarFromCommunity,
    unmarkCommunityAsFeatured,
    unsubscribeFromNewsletter,
    updateCommunity,
    updateCommunityGalleryImageRank,
    updateCommunityListing,
    updateCommunityMember,
    updateCommunityMemberAdminFields,
    updateCommunityMembershipTier,
    updateCommunityNewsletter,
    updateMemberships,
} from "./api/community.ts";

export type func_GetNostrSigner = () => Promise<(Signer & Encrypter) | Error>;
export type func_GetJwt = () => string;

export type RelayKind0Metadata = {
    relayUrl: string;
    event: NostrEvent<NostrKind.META_DATA>;
    metadata: Kind0MetaData;
};

export class Client {
    // Caches
    private me: UserResolver | undefined = undefined;
    private users = new Map<string, UserResolver>();
    private accounts = new Map<string, Account>();
    private places = new Map<number | string, Place>();

    getTimezoneInfo: ReturnType<typeof getTimezoneInfo>;
    getAllThemes: ReturnType<typeof getAllThemes>;

    // Onboarding
    getUserOnboardingProfile: ReturnType<typeof getUserOnboardingProfile>;
    setHostFlag: ReturnType<typeof setHostFlag>;

    // Place
    private _getPlaceNames: ReturnType<typeof getPlaceNames>;
    private _getAllPlaceRegionCountryNames: ReturnType<
        typeof getAllPlaceRegionCountryNames
    >;
    getAccountPlaceRoles: ReturnType<typeof getAccountPlaceRoles>;
    private _getPlaceByOsmRef: ReturnType<typeof getPlaceByOsmRef>;
    private _getPlaceById: ReturnType<typeof getPlaceById>;
    private _getPlaces: ReturnType<typeof getPlaces>;
    private _getPlace: ReturnType<typeof getPlace>;
    getPlaceEvent: ReturnType<typeof getPlaceEvent>;
    getPlaceNotes: ReturnType<typeof getPlaceNotes>;
    getPlaceMetrics: ReturnType<typeof getPlaceMetrics>;
    getPlaceChats: ReturnType<typeof getPlaceChats>;
    getPlaceCategoryScores: ReturnType<typeof getPlaceCategoryScores>;
    getPlaceGalleryImages: ReturnType<typeof getPlaceGalleryImages>;
    postPlaceGalleryImage: ReturnType<typeof postPlaceGalleryImage>;
    deletePlaceGalleryImage: ReturnType<typeof deletePlaceGalleryImage>;

    getRegion: ReturnType<typeof getRegion>;
    getBrands: ReturnType<typeof getBrands>;
    getExchangeRate: ReturnType<typeof getExchangeRate>;

    // Check username availability in Satlantis
    checkUsernameAvailabilityInSatlantis: ReturnType<
        typeof checkUsernameAvailabilityInSatlantis
    >;

    // Event Details getEventDetails
    getEventDetails: ReturnType<typeof getEventDetails>;
    getEventDiscussionReactions: ReturnType<typeof getEventDiscussionReactions>;
    getPublicTicketDetails: ReturnType<typeof getPublicTicketDetails>;
    // Calendar Events
    getEvents: ReturnType<typeof getEvents>;
    getEventCalendars: ReturnType<typeof getEventCalendars>;
    getLinkableCalendarsForEvent: ReturnType<typeof getLinkableCalendarsForEvent>;
    getEventRsvps: ReturnType<typeof getEventRsvps>;
    getEventUserPermission: ReturnType<typeof getEventUserPermission>;
    getEventAttendees: ReturnType<typeof getEventAttendees>;
    getPublicEventRsvps: ReturnType<typeof getPublicEventRsvps>;
    updateRsvpStatus: ReturnType<typeof updateRsvpStatus>;
    acceptRsvp: ReturnType<typeof acceptRsvp>;
    rejectRsvp: ReturnType<typeof rejectRsvp>;
    declineRsvp: ReturnType<typeof declineRsvp>;
    getAccountEventTickets: ReturnType<typeof getAccountEventTickets>;
    getRandomizedEvents: ReturnType<typeof getRandomizedEvents>;
    getPopularEvents: ReturnType<typeof getPopularEvents>;
    getNewestEvents: ReturnType<typeof getNewestEvents>;
    getFeaturedEvents: ReturnType<typeof getFeaturedEvents>;
    getNearbyEvents: ReturnType<typeof getNearbyEvents>;
    getRecommendedEvents: ReturnType<typeof getRecommendedEvents>;
    getEventById: ReturnType<typeof getEventById>;
    getPlaceCalendarEvents: ReturnType<typeof getPlaceCalendarEvents>;
    deletePlaceCalendarEvent: ReturnType<typeof deletePlaceCalendarEvent>;
    deletePlaceCalendarEventById: ReturnType<typeof deletePlaceCalendarEventById>;
    postCalendarEventRSVP: ReturnType<typeof postCalendarEventRSVP>;
    postPlaceCalendarEvent: ReturnType<typeof postPlaceCalendarEvent>;
    createEventInCalendar: ReturnType<typeof createEventInCalendar>;
    updateEventInCalendar: ReturnType<typeof updateEventInCalendar>;
    getEventInCalendarSettings: ReturnType<typeof getEventInCalendarSettings>;
    postCalendarEventAnnouncementV2: ReturnType<
        typeof postCalendarEventAnnouncementV2
    >;
    sendAnnouncementPreview: ReturnType<typeof sendAnnouncementPreview>;
    deleteAnnouncement: ReturnType<typeof deleteAnnouncement>;
    getAnnouncement: ReturnType<typeof getAnnouncement>;
    getAnnouncementDeliveries: ReturnType<typeof getAnnouncementDeliveries>;
    getEventSurveys: ReturnType<typeof getEventSurveys>;
    createEventSurvey: ReturnType<typeof createEventSurvey>;
    updateEventSurvey: ReturnType<typeof updateEventSurvey>;
    deleteEventSurvey: ReturnType<typeof deleteEventSurvey>;
    sendEventSurveyPreview: ReturnType<typeof sendEventSurveyPreview>;
    sendEventSurvey: ReturnType<typeof sendEventSurvey>;
    setEventSurveyClosed: ReturnType<typeof setEventSurveyClosed>;
    getEventSurveyResults: ReturnType<typeof getEventSurveyResults>;
    getEventInvitations: ReturnType<typeof getEventInvitations>;
    getEventInvitation: ReturnType<typeof getEventInvitation>;
    getPublicEventSurvey: ReturnType<typeof getPublicEventSurvey>;
    submitPublicEventSurveyResponse: ReturnType<typeof submitPublicEventSurveyResponse>;
    savePublicEventSurveyRating: ReturnType<typeof savePublicEventSurveyRating>;
    setAnnouncementDiscussion: ReturnType<typeof setAnnouncementDiscussion>;
    putAnnouncementContent: ReturnType<typeof putAnnouncementContent>;
    putEventDiscussionNote: ReturnType<typeof putEventDiscussionNote>;
    getCalendarEventNostrDraft: ReturnType<typeof getCalendarEventNostrDraft>;
    putCalendarEventNostrVersion: ReturnType<typeof putCalendarEventNostrVersion>;
    putCalendarEventOwner: ReturnType<typeof putCalendarEventOwner>;
    republishAnnouncement: ReturnType<typeof republishAnnouncement>;
    postCalendarEventNote: ReturnType<typeof postCalendarEventNote>;
    postEventDiscussionReaction: ReturnType<typeof postEventDiscussionReaction>;
    putUpdateCalendarEvent: ReturnType<typeof putUpdateCalendarEvent>;
    relistCalendarEvent: ReturnType<typeof relistCalendarEvent>;
    unlistCalendarEvent: ReturnType<typeof unlistCalendarEvent>;
    unhideAttendeesCalendarEvent: ReturnType<typeof unhideAttendeesCalendarEvent>;
    hideAttendeesCalendarEvent: ReturnType<typeof hideAttendeesCalendarEvent>;
    setEventTheme: ReturnType<typeof setEventTheme>;
    setEventFontStyle: ReturnType<typeof setEventFontStyle>;
    setEventSpeakersTitle: ReturnType<typeof setEventSpeakersTitle>;
    setEventBackgroundTexture: ReturnType<typeof setEventBackgroundTexture>;
    hideLocationCalendarEvent: ReturnType<typeof hideLocationCalendarEvent>;
    unhideLocationCalendarEvent: ReturnType<typeof unhideLocationCalendarEvent>;
    respondCalendarEventCohostInvitation: ReturnType<
        typeof respondCalendarEventCohostInvitation
    >;
    updateCalendarEventCohostRole: ReturnType<
        typeof updateCalendarEventCohostRole
    >;
    removeCalendarEventCohost: ReturnType<
        typeof removeCalendarEventCohost
    >;
    getAccountCalendarEvents: ReturnType<typeof getAccountCalendarEvents>;
    getCalendarEventTypes: ReturnType<typeof getCalendarEventTypes>;
    downloadCalendarEventAttendees: ReturnType<
        typeof downloadCalendarEventAttendees
    >;
    downloadCalendarEventIcsFile: ReturnType<typeof downloadCalendarEventIcsFile>;
    saveRegistrationQuestions: ReturnType<typeof saveRegistrationQuestions>;
    saveRsvpConfirmationMessage: ReturnType<typeof saveRsvpConfirmationMessage>;
    sendRsvpConfirmationPreview: ReturnType<typeof sendRsvpConfirmationPreview>;
    unmarkCalendarEventAsFeatured: ReturnType<
        typeof unmarkCalendarEventAsFeatured
    >;
    markCalendarEventAsFeatured: ReturnType<typeof markCalendarEventAsFeatured>;
    inviteAttendees: ReturnType<typeof inviteAttendees>;
    inviteEventGuests: ReturnType<typeof inviteEventGuests>;
    inviteEventGuestsCSV: ReturnType<typeof inviteEventGuestsCSV>;
    sendInviteAttendeesPreview: ReturnType<typeof sendInviteAttendeesPreview>;
    createEventCoupon: ReturnType<typeof createEventCoupon>;
    updateEventCoupon: ReturnType<typeof updateEventCoupon>;
    deleteEventCoupon: ReturnType<typeof deleteEventCoupon>;
    getEventCouponByCode: ReturnType<typeof getEventCouponByCode>;
    getEventCoupons: ReturnType<typeof getEventCoupons>;
    getPlanCoupons: ReturnType<typeof getPlanCoupons>;
    previewEventCoupon: ReturnType<typeof previewEventCoupon>;
    createEventTicketType: ReturnType<typeof createEventTicketType>;
    updateEventTicketType: ReturnType<typeof updateEventTicketType>;
    updateEventTicketStatus: ReturnType<typeof updateEventTicketStatus>;
    cancelEventTicket: ReturnType<typeof cancelEventTicket>;
    cancelOwnEventTicket: ReturnType<typeof cancelOwnEventTicket>;
    refundEventTicket: ReturnType<typeof refundEventTicket>;
    changeTicketType: ReturnType<typeof changeTicketType>;
    deleteEventTicketType: ReturnType<typeof deleteEventTicketType>;
    getEventTicketType: ReturnType<typeof getEventTicketType>;
    getEventTicketTypes: ReturnType<typeof getEventTicketTypes>;
    createProduct: ReturnType<typeof createProduct>;
    getProducts: ReturnType<typeof getProducts>;
    getProduct: ReturnType<typeof getProduct>;
    updateProduct: ReturnType<typeof updateProduct>;
    deleteProduct: ReturnType<typeof deleteProduct>;
    getEventProducts: ReturnType<typeof getEventProducts>;
    getEventAddons: ReturnType<typeof getEventAddons>;
    getEventAddonSales: ReturnType<typeof getEventAddonSales>;
    getMyEventAddons: ReturnType<typeof getMyEventAddons>;
    setEventAddonSaleFulfilled: ReturnType<typeof setEventAddonSaleFulfilled>;
    refundEventAddonSale: ReturnType<typeof refundEventAddonSale>;
    createDoorAddonOrder: ReturnType<typeof createDoorAddonOrder>;
    assignGuestAddons: ReturnType<typeof assignGuestAddons>;
    cancelEventAddonSale: ReturnType<typeof cancelEventAddonSale>;
    createDoorTicketOrder: ReturnType<typeof createDoorTicketOrder>;
    createEventAddon: ReturnType<typeof createEventAddon>;
    updateEventAddon: ReturnType<typeof updateEventAddon>;
    deleteEventAddon: ReturnType<typeof deleteEventAddon>;
    purchaseEventTicket: ReturnType<typeof purchaseEventTicket>;
    getEventTicketPaymentStatus: ReturnType<typeof getEventTicketPaymentStatus>;
    switchTicketPaymentMethod: ReturnType<typeof switchTicketPaymentMethod>;
    payApprovalOrder: ReturnType<typeof payApprovalOrder>;
    dismissTicketOrder: ReturnType<typeof dismissTicketOrder>;
    assignTicketToRSVP: ReturnType<typeof assignTicketToRSVP>;
    addTicketToRsvp: ReturnType<typeof addTicketToRsvp>;
    removeTicketFromUser: ReturnType<typeof removeTicketFromUser>;
    refundTicketsInRsvp: ReturnType<typeof refundTicketsInRsvp>;
    getEventFinancialsSummary: ReturnType<typeof getEventFinancialsSummary>;
    getEventAnalytics: ReturnType<typeof getEventAnalytics>;
    getEventPayments: ReturnType<typeof getEventPayments>;
    getEventTicketWithdrawalFee: ReturnType<typeof getEventTicketWithdrawalFee>;
    getEventFinancialsWithdrawalStatus: ReturnType<
        typeof getEventFinancialsWithdrawalStatus
    >;
    postEventFinancialsWithdraw: ReturnType<typeof postEventFinancialsWithdraw>;
    getEventFinancialsWithdrawalFeeEstimations: ReturnType<
        typeof getEventFinancialsWithdrawalFeeEstimations
    >;
    createCalendar: ReturnType<typeof createCalendar>;
    editCalendar: ReturnType<typeof editCalendar>;
    deleteCalendar: ReturnType<typeof deleteCalendar>;
    addEventToCalendar: ReturnType<typeof addEventToCalendar>;
    removeEventFromCalendar: ReturnType<typeof removeEventFromCalendar>;
    setOfficialCalendarToEvent: ReturnType<typeof setOfficialCalendarToEvent>;
    unsetOfficialCalendarFromEvent: ReturnType<
        typeof unsetOfficialCalendarFromEvent
    >;
    getCalendarByID: ReturnType<typeof getCalendarByID>;
    submitEventToCalendar: ReturnType<typeof submitEventToCalendar>;
    approveEventSubmission: ReturnType<typeof approveEventSubmission>;
    declineEventSubmission: ReturnType<typeof declineEventSubmission>;
    getEventSubmissions: ReturnType<typeof getEventSubmissions>;
    importEventFromUrl: ReturnType<typeof importEventFromUrl>;
    subscribeToCalendar: ReturnType<typeof subscribeToCalendar>;
    unsubscribeFromCalendar: ReturnType<typeof unsubscribeFromCalendar>;
    isSubscribedToCalendar: ReturnType<typeof isSubscribedToCalendar>;
    getUserCalendarSubscriptions: ReturnType<typeof getUserCalendarSubscriptions>;
    getCalendarSubscribers: ReturnType<typeof getCalendarSubscribers>;
    getEventsContacts: ReturnType<typeof getEventsContacts>;
    getUserEventsImages: ReturnType<typeof getUserEventsImages>;
    getAccountRolesForCalendar: ReturnType<typeof getAccountRolesForCalendar>;
    GetUserEventsFromCalendar: ReturnType<typeof GetUserEventsFromCalendar>;
    GetUserPaymentsFromCalendar: ReturnType<typeof GetUserPaymentsFromCalendar>;
    GetAccountEventsFromCalendar: ReturnType<typeof GetAccountEventsFromCalendar>;
    GetAccountPaymentsFromCalendar: ReturnType<typeof GetAccountPaymentsFromCalendar>;
    markCalendarAsFeatured: ReturnType<typeof markCalendarAsFeatured>;
    unmarkCalendarAsFeatured: ReturnType<typeof unmarkCalendarAsFeatured>;
    getCalendarEventTags: ReturnType<typeof getCalendarEventTags>;
    getRecommendedCalendarEventTags: ReturnType<
        typeof getRecommendedCalendarEventTags
    >;
    generateAiEventDescription: ReturnType<typeof generateAiEventDescription>;
    createCalendarEventTag: ReturnType<typeof createCalendarEventTag>;
    getFeaturedCalendars: ReturnType<typeof getFeaturedCalendars>;
    getNearbyCalendars: ReturnType<typeof getNearbyCalendars>;
    getNewestCalendars: ReturnType<typeof getNewestCalendars>;
    getPopularCalendars: ReturnType<typeof getPopularCalendars>;
    getRecommendedCalendars: ReturnType<typeof getRecommendedCalendars>;
    searchCalendars: ReturnType<typeof searchCalendars>;
    getCalendarsRandomized: ReturnType<typeof getCalendarsRandomized>;
    getEventsFromCalendar: ReturnType<typeof getEventsFromCalendar>;
    getEventsFromCalendarPaginated: ReturnType<typeof getEventsFromCalendarPaginated>;
    deleteCalendarEventNote: ReturnType<typeof deleteCalendarEventNote>;

    // Calendar Event Drafts
    createCalendarEventDraft: ReturnType<typeof createCalendarEventDraft>;
    getCalendarEventDrafts: ReturnType<typeof getCalendarEventDrafts>;
    getCalendarEventDraftById: ReturnType<typeof getCalendarEventDraftById>;
    updateCalendarEventDraft: ReturnType<typeof updateCalendarEventDraft>;
    deleteCalendarEventDraft: ReturnType<typeof deleteCalendarEventDraft>;

    // Calendar admins(contributors)
    inviteContributorToCollection: ReturnType<typeof inviteContributorToCollection>;
    removeContributorFromCollection: ReturnType<typeof removeContributorFromCollection>;
    acceptInvitationToCollection: ReturnType<typeof acceptInvitationToCollection>;
    declineInvitationToCollection: ReturnType<typeof declineInvitationToCollection>;
    canEditCalendar: ReturnType<typeof canEditCalendar>;

    // Account
    /**
     * @unstable
     */
    private _getAccount: ReturnType<typeof getAccount>;
    private _getAccountFollowings: ReturnType<typeof getAccountFollowings>;
    private _getAccountFollowers: ReturnType<typeof getAccountFollowers>;
    getAccountsBySearch: ReturnType<typeof getAccountsBySearch>;
    getAccountDTO: ReturnType<typeof getAccountDTO>;
    searchAccountViaEmail: ReturnType<typeof searchAccountViaEmail>;
    getCalendarEventCohosts: ReturnType<typeof getCalendarEventCohosts>;
    sendCohostEmailInviteToCalendarEvent: ReturnType<
        typeof sendCohostEmailInviteToCalendarEvent
    >;
    removeCohostFromCalendarEvent: ReturnType<typeof removeCohostFromCalendarEvent>;
    getCalendarEventSpeakers: ReturnType<typeof getCalendarEventSpeakers>;
    inviteSpeakersToCalendarEvent: ReturnType<typeof inviteSpeakersToCalendarEvent>;
    respondCalendarEventSpeakerInvitation: ReturnType<typeof respondCalendarEventSpeakerInvitation>;
    removeSpeakerFromCalendarEvent: ReturnType<typeof removeSpeakerFromCalendarEvent>;
    updateCalendarEventSpeaker: ReturnType<typeof updateCalendarEventSpeaker>;
    orderCalendarEventSpeakers: ReturnType<typeof orderCalendarEventSpeakers>;
    getCalendarsByAccount: ReturnType<typeof getCalendarsByAccount>;
    getAccountCalendarSubscriptions: ReturnType<typeof getAccountCalendarSubscriptions>;
    getUserCalendars: ReturnType<typeof getUserCalendars>;
    getEventsByAccount: ReturnType<typeof getEventsByAccount>;
    getAllUserEvents: ReturnType<typeof getAllUserEvents>;
    createAccount: ReturnType<typeof createAccount>;
    /**
     * @unstable
     */
    private updateAccount: ReturnType<typeof updateAccount>;
    deleteAccount: ReturnType<typeof deleteAccount>;
    _blackListAccount: ReturnType<typeof blacklistAccount>;
    blacklistAccountWithNpub: ReturnType<typeof blacklistAccount>;
    unblacklistAccount: ReturnType<typeof unblacklistAccount>;
    getBlacklistedAccounts: ReturnType<typeof getBlacklistedAccounts>;
    getUserFollowers: ReturnType<typeof getUserFollowers>;
    getAccountActivities: ReturnType<typeof getAccountActivities>;
    getUserActivities: ReturnType<typeof getUserActivities>;
    getUserTodos: ReturnType<typeof getUserTodos>;
    updateAdditionalPictures: ReturnType<typeof updateAdditionalPictures>;
    getCommunityBanners: ReturnType<typeof getCommunityBanners>;
    getSystemBanners: ReturnType<typeof getSystemBanners>;
    getSystemVersion: ReturnType<typeof getSystemVersion>;
    // premium
    getPlans: ReturnType<typeof getPlans>;
    createPlan: ReturnType<typeof createPlan>;
    updatePlan: ReturnType<typeof updatePlan>;
    getUserPlan: ReturnType<typeof getUserPlan>;
    getUserPlanUsage: ReturnType<typeof getUserPlanUsage>;
    previewPlanCoupon: ReturnType<typeof previewPlanCoupon>;
    subscribeToPlan: ReturnType<typeof subscribeToPlan>;
    cancelScheduledPlanChange: ReturnType<typeof cancelScheduledPlanChange>;
    modifyPlanSubscription: ReturnType<typeof modifyPlanSubscription>;
    startPlanCardSetup: ReturnType<typeof startPlanCardSetup>;
    confirmPlanCardSetup: ReturnType<typeof confirmPlanCardSetup>;
    startPlanLightningInvoice: ReturnType<typeof startPlanLightningInvoice>;
    startPlanOnchainPayment: ReturnType<typeof startPlanOnchainPayment>;
    getPlanPaymentStatus: ReturnType<typeof getPlanPaymentStatus>;

    // note
    private getNotesOfPubkey: ReturnType<typeof getNotesOfPubkey>;
    private getNotes: ReturnType<typeof getNotes>;
    private buildGlobalFeed: ReturnType<typeof buildGlobalFeed>;
    getNote: ReturnType<typeof getNote>;
    getNoteByNostrId: ReturnType<typeof getNoteByNostrId>;
    getIpInfo: ReturnType<typeof getIpInfo>;
    getNoteReactionsById: ReturnType<typeof getNoteReactionsById>;
    getNoteCommentsById: ReturnType<typeof getNoteCommentsById>;

    // Notifications
    getNotifications: ReturnType<typeof getNotifications>;

    // Wallet
    getWallet: ReturnType<typeof getWallet>;
    createReceiveInvoice: ReturnType<typeof createReceiveInvoice>;
    sendPayment: ReturnType<typeof sendPayment>;
    estimatePaymentFee: ReturnType<typeof estimatePaymentFee>;
    checkLightningAddress: ReturnType<typeof checkLightningAddress>;
    getTransactionHistory: ReturnType<typeof getTransactionHistory>;
    getTransactionDetails: ReturnType<typeof getTransactionDetails>;
    decodeInvoice: ReturnType<typeof decodeInvoice>;
    getWalletExchangeRate: ReturnType<typeof getWalletExchangeRate>;
    getContacts: ReturnType<typeof getContacts>;
    createContact: ReturnType<typeof createContact>;
    getContact: ReturnType<typeof getContact>;
    updateContact: ReturnType<typeof updateContact>;
    deleteContact: ReturnType<typeof deleteContact>;
    /** @deprecated Use getContacts. Only those that can be paid. Kept for mobile-app, like the four below. */
    getLightningContacts: ReturnType<typeof getLightningContacts>;
    /** @deprecated Use createContact. */
    createLightningContact: (payload: LightningContactPayload) => Promise<LightningContactDTO | Error>;
    /** @deprecated Use getContact. */
    getLightningContact: ReturnType<typeof getContact>;
    /** @deprecated Use updateContact. */
    updateLightningContact: ReturnType<typeof updateContact>;
    /** @deprecated Use deleteContact. */
    deleteLightningContact: ReturnType<typeof deleteContact>;

    // Event Wallet
    getEventWallets: ReturnType<typeof getEventWallets>;
    getEventWallet: ReturnType<typeof getEventWallet>;
    createEventReceiveInvoice: ReturnType<typeof createEventReceiveInvoice>;
    sendEventPayment: ReturnType<typeof sendEventPayment>;
    bulkSendEventPayment: ReturnType<typeof bulkSendEventPayment>;
    estimateEventPaymentFee: ReturnType<typeof estimateEventPaymentFee>;
    getEventTransactionHistory: ReturnType<typeof getEventTransactionHistory>;
    getEventTransactionDetails: ReturnType<typeof getEventTransactionDetails>;
    decodeEventInvoice: ReturnType<typeof decodeEventInvoice>;
    updateEventWalletLightningAddress: ReturnType<typeof updateEventWalletLightningAddress>;

    // Community Wallet (the wallet itself: getCommunityWallet)
    getCommunityWallets: ReturnType<typeof getCommunityWallets>;
    createCommunityReceiveInvoice: ReturnType<typeof createCommunityReceiveInvoice>;
    sendCommunityPayment: ReturnType<typeof sendCommunityPayment>;
    estimateCommunityPaymentFee: ReturnType<typeof estimateCommunityPaymentFee>;
    getCommunityTransactionHistory: ReturnType<typeof getCommunityTransactionHistory>;
    getCommunityTransactionDetails: ReturnType<typeof getCommunityTransactionDetails>;
    decodeCommunityInvoice: ReturnType<typeof decodeCommunityInvoice>;
    updateCommunityWalletLightningAddress: ReturnType<typeof updateCommunityWalletLightningAddress>;

    // Location
    getLocationsWithinBoundingBox: ReturnType<
        typeof getLocationsWithinBoundingBox
    >;
    suggestLocation: ReturnType<typeof suggestLocation>;
    suggestDestination: ReturnType<typeof suggestDestination>;
    getNearbyDestinations: ReturnType<typeof getNearbyDestinations>;
    getLocationByID: ReturnType<typeof getLocation>;
    getLocationByGoogleId: ReturnType<typeof getLocationByGoogleId>;
    getLocationsByPlaceID: ReturnType<typeof getLocationsByPlaceID>;
    getNearbyLocations: ReturnType<typeof getNearbyLocations>;
    updateLocation: ReturnType<typeof updateLocation>;
    private getLocationOwner: ReturnType<typeof getLocationOwner>;
    getLocationGalleryImages: ReturnType<typeof getLocationGalleryImages>;
    private _postLocationGalleryImage: ReturnType<
        typeof postLocationGalleryImage
    >;
    updateLocationGalleryImage: ReturnType<typeof updateLocationGalleryImage>;
    getGlobalLocations: ReturnType<typeof getGlobalLocations>;
    deleteLocationGalleryImage: ReturnType<typeof deleteLocationGalleryImage>;
    promoteLocationGalleryImageToBanner: ReturnType<
        typeof promoteLocationGalleryImageToBanner
    >;
    getLocationsByPlaceIDRandomized: ReturnType<
        typeof getLocationsByPlaceIDRandomized
    >;
    getLocationLinks: ReturnType<typeof getLocationLinks>;
    getAccountRolesForLocation: ReturnType<typeof getAccountRolesForLocation>;
    getRecommendedLocations: ReturnType<typeof getRecommendedLocations>; // Use getSuggestedLocations instead
    getRecommendedLocationsGlobal: ReturnType<
        typeof getRecommendedLocationsGlobal
    >;
    getRecommendedPlaces: ReturnType<typeof getRecommendedPlaces>;
    getRandomizedPlaces: ReturnType<typeof getRandomizedPlaces>;
    getNewestPlaces: ReturnType<typeof getNewestPlaces>;
    getLocationTagsByPlaceID: ReturnType<typeof getLocationTagsByPlaceID>;
    getLocationTagsV2: ReturnType<typeof getLocationTagsV2>;
    getSimilarLocations: ReturnType<typeof getSimilarLocations>;
    mapUserToDestination: ReturnType<typeof mapUserToDestination>;
    reportLocation: ReturnType<typeof reportLocation>;

    // address
    addressLookup: ReturnType<typeof addressLookup>;
    getCoordinatesByAddress: ReturnType<typeof getCoordinatesByAddress>;
    getCoordinatesByGoogleId: ReturnType<typeof getCoordinatesByGoogleId>;

    // auth
    loginNostr: ReturnType<typeof loginNostr>;
    login: ReturnType<typeof login>;
    initiatePasswordReset: ReturnType<typeof initiatePasswordReset>;
    resetPassword: ReturnType<typeof resetPassword>;
    resendEmailVerification: ReturnType<typeof resendEmailVerification>;
    setEmailAndSendOTP: ReturnType<typeof setEmailAndSendOTP>;
    updateAccountEmail: ReturnType<typeof updateAccountEmail>;
    getAccountPrivateKey: ReturnType<typeof getAccountPrivateKey>;
    verifyEmail: ReturnType<typeof verifyEmail>;
    sendOTP: ReturnType<typeof sendOTP>;
    verifyOTP: ReturnType<typeof verifyOTP>;
    authApple: ReturnType<typeof authApple>;
    authGoogle: ReturnType<typeof authGoogle>;
    authWhop: ReturnType<typeof authWhop>;
    sendEventSignup: ReturnType<typeof sendEventSignup>;

    /////////////////
    // authed APIs //
    /////////////////
    // acount role
    getUserAccount: ReturnType<typeof getUserAccount>;
    getTicketAppleWalletData: ReturnType<typeof getTicketAppleWalletData>;
    getTicketGoogleWalletData: ReturnType<typeof getTicketGoogleWalletData>;
    removeAccountRole: ReturnType<typeof removeAccountRole>;
    addAccountRole: ReturnType<typeof addAccountRole>;
    saveDeviceInfo: ReturnType<typeof saveDeviceInfo>;
    getFollowedByAccounts: ReturnType<typeof getFollowedByAccounts>;
    reportContent: ReturnType<typeof reportContent>;
    followTierZeroPlaces: ReturnType<typeof followTierZeroPlaces>;
    blockAccount: ReturnType<typeof blockAccount>;
    unblockAccount: ReturnType<typeof unblockAccount>;
    muteAccount: ReturnType<typeof muteAccount>;
    unmuteAccount: ReturnType<typeof unmuteAccount>;
    checkBlockStatus: ReturnType<typeof checkBlockStatus>;
    getBlockedAccounts: ReturnType<typeof getBlockedAccounts>;
    getMutedAccounts: ReturnType<typeof getMutedAccounts>;
    /**
     * @unstable
     */
    private updateAccountFollowingList: ReturnType<
        typeof updateAccountFollowingList
    >;
    /**
     * get a list of interests acknowledged by the backend
     */
    createInterests: ReturnType<typeof createInterests>;
    getAccountInterests: ReturnType<typeof getAccountInterests>;
    getInterests: ReturnType<typeof getInterests>;
    getInterestImages: ReturnType<typeof getInterestImages>;
    searchInterestImages: ReturnType<typeof searchInterestImages>;
    getRecommendedFollows: ReturnType<typeof getRecommendedFollows>;

    // nostr note
    /**
     * @deprecated prefer to other .post methods
     * remove after: 2024/11/01
     */
    _postNote: ReturnType<typeof postNote>;
    deleteNote: ReturnType<typeof deleteNote>;
    postReaction: ReturnType<typeof postReaction>;
    recordNotesAsSeen: ReturnType<typeof recordNotesAsSeen>;
    signEvent: ReturnType<typeof signEvent>;

    // s3
    private presign: ReturnType<typeof presign>;

    // place
    updatePlace: ReturnType<typeof updatePlace>;
    setPlacesActive: ReturnType<typeof setPlacesActive>;
    adminUpdatePlace: ReturnType<typeof adminUpdatePlace>;
    getPlaceUsage: ReturnType<typeof getPlaceUsage>;
    deletePlaces: ReturnType<typeof deletePlaces>;

    // Ambassador
    postAmbassadorInquiry: ReturnType<typeof postAmbassadorInquiry>;

    /**
     * COLLECTIONS.
     */
    // GET COLLECTION.
    getCollectionById: ReturnType<typeof getCollectionById>;

    // COLLECTION CRUD.
    createCollection: ReturnType<typeof createCollection>;
    editCollection: ReturnType<typeof editCollection>;
    markCollectionAsFeatured: ReturnType<typeof markCollectionAsFeatured>;
    unmarkCollectionAsFeatured: ReturnType<typeof unmarkCollectionAsFeatured>;
    deleteCollection: ReturnType<typeof deleteCollection>;

    // MANAGE COLLECTION LOCATIONS.
    addLocationToCollections: ReturnType<typeof addLocationToCollections>;
    removeLocationFromCollections: ReturnType<
        typeof removeLocationFromCollections
    >;
    updateLocationCollections: ReturnType<typeof updateLocationCollections>;
    updateCollectionLocation: ReturnType<typeof updateCollectionLocation>;

    // SEARCH & DISCOVERY.
    searchCollections: ReturnType<typeof searchCollections>;
    getNewestCollections: ReturnType<typeof getNewestCollections>;
    getPopularCollections: ReturnType<typeof getPopularCollections>;
    getRecommendedCollections: ReturnType<typeof getRecommendedCollections>;
    getCollectors: ReturnType<typeof getCollectors>;
    getFeaturedCollections: ReturnType<typeof getFeaturedCollections>;

    // ACCOUNT COLLECTIONS.
    getUserCollections: ReturnType<typeof getUserCollections>;
    getUserCollectionsForLocation: ReturnType<
        typeof getUserCollectionsForLocation
    >;
    getAccountCollections: ReturnType<typeof getAccountCollections>;

    // SAVE COLLECTIONS.
    saveCollection: ReturnType<typeof saveCollection>;
    unsaveCollection: ReturnType<typeof unsaveCollection>;
    getCollectionSaves: ReturnType<typeof getCollectionSaves>;

    // SHARING & COLLABORATION.
    getCollectionViewers: ReturnType<typeof getCollectionViewers>;
    addViewerToCollection: ReturnType<typeof addViewerToCollection>;
    removeViewerFromCollection: ReturnType<typeof removeViewerFromCollection>;
    inviteContributorToCalendar: ReturnType<
        typeof inviteContributorToCalendar
    >;
    acceptInvitationToCalendar: ReturnType<typeof acceptInvitationToCalendar>;
    declineInvitationToCalendar: ReturnType<
        typeof declineInvitationToCalendar
    >;
    removeContributorFromCalendar: ReturnType<
        typeof removeContributorFromCalendar
    >;
    canEditCollection: ReturnType<typeof canEditCollection>;

    // IMPORT GOOGLE MAPS COLLECTION.
    importGoogleMapsCollection: ReturnType<typeof importGoogleMapsCollection>;

    // Account Search.
    getAccountById: ReturnType<typeof getAccountById>;

    getVanityPathMapping: ReturnType<typeof getVanityPathMapping>;

    // Event Ticket Order / Refunds
    getEventUserFinancialTimeline: ReturnType<
        typeof getEventUserFinancialTimeline
    >;
    getSingleOrderHistory: ReturnType<typeof getSingleOrderHistory>;
    refundOrder: ReturnType<typeof refundOrder>;
    getRefundStatus: ReturnType<typeof getRefundStatus>;
    getRefundFeeEstimation: ReturnType<typeof getRefundFeeEstimation>;

    // Personas
    getPersonas: ReturnType<typeof getPersonas>;
    updateUserPersonas: ReturnType<typeof updateUserPersonas>;

    // Stripe
    connectStripeAccount: ReturnType<typeof connectStripeAccount>;
    disconnectStripeAccount: ReturnType<typeof disconnectStripeAccount>;
    getAllStripeAccounts: ReturnType<typeof getAllStripeAccounts>;
    setDefaultStripeAccount: ReturnType<typeof setDefaultStripeAccount>;
    linkStripeAccountToEvent: ReturnType<typeof linkStripeAccountToEvent>;

    // PayWay
    paywayStep1: ReturnType<typeof paywayStep1>;
    paywayStep3: ReturnType<typeof paywayStep3>;
    paywayFinalize: ReturnType<typeof paywayFinalize>;
    paywayVoidOrder: ReturnType<typeof paywayVoidOrder>;

    // Community Stripe
    getCommunityStripeStatus: ReturnType<typeof getCommunityStripeStatus>;
    connectCommunityStripeAccount: ReturnType<typeof connectCommunityStripeAccount>;
    linkStripeAccountToCommunity: ReturnType<typeof linkStripeAccountToCommunity>;
    unlinkStripeAccountFromCommunity: ReturnType<typeof unlinkStripeAccountFromCommunity>;

    /**
     *
    secure.HandleFunc("/calendar/{calendarId}/community", rest.CreateCommunityFromCalendar).Methods("POST")

    // Members
    secure.HandleFunc("/communities/{communityId}/members", rest.ListCommunityMembers).Methods("GET")
    secure.HandleFunc("/communities/{communityId}/members", rest.AddMembersToCommunity).Methods("POST")
    secure.HandleFunc("/communities/{communityId}/members", rest.RemoveMembersFromCommunity).Methods("DELETE")
    secure.HandleFunc("/communities/{communityId}/admins", rest.ListCommunityAdmins).Methods("GET")

    // Newsletters
    secure.HandleFunc("/communities/{communityId}/newsletters", rest.CreateCommunityNewsletter).Methods("POST")
    secure.HandleFunc("/communities/{communityId}/newsletters/{newsletterId}", rest.UpdateCommunityNewsletter).Methods("PUT")
    secure.HandleFunc("/communities/{communityId}/newsletters/{newsletterId}", rest.DeleteCommunityNewsletter).Methods("DELETE")
    secure.HandleFunc("/communities/{communityId}/newsletters/{newsletterId}", rest.GetCommunityNewsletter).Methods("GET")
    secure.HandleFunc("/communities/{communityId}/newsletters", rest.GetCommunityNewsletters).Methods("GET")
    secure.HandleFunc("/communities/{communityId}/newsletters/{newsletterId}/preview", rest.PreviewCommunityNewsletter).Methods("POST")
    secure.HandleFunc("/communities/{communityId}/newsletters/{newsletterId}/send", rest.SendCommunityNewsletter).Methods("POST")
    */
    // Community
    createCommunity: ReturnType<typeof createCommunity>;
    updateCommunity: ReturnType<typeof updateCommunity>;
    changeCommunityCurrency: ReturnType<typeof changeCommunityCurrency>;
    deleteCommunity: ReturnType<typeof deleteCommunity>;
    searchCommunities: ReturnType<typeof searchCommunities>;
    getFeaturedCommunities: ReturnType<typeof getFeaturedCommunities>;
    getNearbyCommunities: ReturnType<typeof getNearbyCommunities>;
    getNewestCommunities: ReturnType<typeof getNewestCommunities>;
    getUserCommunities: ReturnType<typeof getUserCommunities>;
    getAccountCommunities: ReturnType<typeof getAccountCommunities>;
    createCommunityFromCalendar: ReturnType<
        typeof createCommunityFromCalendar
    >;
    getCommunities: ReturnType<typeof getCommunities>;
    getCommunityById: ReturnType<typeof getCommunityById>;
    getCommunityUserPermission: ReturnType<typeof getCommunityUserPermission>;
    getPublicCommunityAdmins: ReturnType<typeof getPublicCommunityAdmins>;
    listCommunityAdmins: ReturnType<typeof listCommunityAdmins>;
    inviteCommunityAdmin: ReturnType<typeof inviteCommunityAdmin>;
    acceptCommunityAdminInvitation: ReturnType<typeof acceptCommunityAdminInvitation>;
    inviteCommunityMembers: ReturnType<typeof inviteCommunityMembers>;
    inviteCommunityMembersByContacts: ReturnType<
        typeof inviteCommunityMembersByContacts
    >;
    importCommunityProspectsByContacts: ReturnType<
        typeof importCommunityProspectsByContacts
    >;
    inviteCommunityMembersCSV: ReturnType<typeof inviteCommunityMembersCSV>;
    declineCommunityAdminInvitation: ReturnType<typeof declineCommunityAdminInvitation>;
    listCommunityMembers: ReturnType<typeof listCommunityMembers>;
    listCommunityMembersAndProspects: ReturnType<
        typeof listCommunityMembersAndProspects
    >;
    downloadCommunityMembersAndProspectsCsv: ReturnType<
        typeof downloadCommunityMembersAndProspectsCsv
    >;
    listCommunityMembersMini: ReturnType<typeof listCommunityMembersMini>;
    addMembersToCommunity: ReturnType<typeof addMembersToCommunity>;
    removeMembersFromCommunity: ReturnType<typeof removeMembersFromCommunity>;
    listBannedCommunityMembers: ReturnType<typeof listBannedCommunityMembers>;
    unbanCommunityMember: ReturnType<typeof unbanCommunityMember>;
    /** @deprecated Use {@link Client.updateCommunityMember} - this only ever upgrades a tier. */
    updateMemberships: ReturnType<typeof updateMemberships>;
    getCommunityMember: ReturnType<typeof getCommunityMember>;
    updateCommunityMember: ReturnType<typeof updateCommunityMember>;
    updateCommunityMemberAdminFields: ReturnType<
        typeof updateCommunityMemberAdminFields
    >;
    getCommunityMemberTimeline: ReturnType<typeof getCommunityMemberTimeline>;
    listCommunityProspects: ReturnType<typeof listCommunityProspects>;
    addProspectsToCommunity: ReturnType<typeof addProspectsToCommunity>;
    removeCommunityAdmins: ReturnType<typeof removeCommunityAdmins>;
    linkCalendarToCommunity: ReturnType<typeof linkCalendarToCommunity>;
    unlinkCalendarFromCommunity: ReturnType<typeof unlinkCalendarFromCommunity>;
    markCommunityAsFeatured: ReturnType<typeof markCommunityAsFeatured>;
    unmarkCommunityAsFeatured: ReturnType<typeof unmarkCommunityAsFeatured>;
    transferCommunityOwnership: ReturnType<typeof transferCommunityOwnership>;
    updateCommunityListing: ReturnType<typeof updateCommunityListing>;
    addCommunityGalleryImage: ReturnType<typeof addCommunityGalleryImage>;
    updateCommunityGalleryImageRank: ReturnType<
        typeof updateCommunityGalleryImageRank
    >;
    removeCommunityGalleryImage: ReturnType<typeof removeCommunityGalleryImage>;
    getCommunityGalleryImages: ReturnType<typeof getCommunityGalleryImages>;
    createCommunityNewsletter: ReturnType<
        typeof createCommunityNewsletter
    >;
    updateCommunityNewsletter: ReturnType<
        typeof updateCommunityNewsletter
    >;
    deleteCommunityNewsletter: ReturnType<
        typeof deleteCommunityNewsletter
    >;
    getCommunityNewsletter: ReturnType<typeof getCommunityNewsletter>;
    getCommunityNewsletterDeliveries: ReturnType<typeof getCommunityNewsletterDeliveries>;
    getCommunityNewsletterAudienceReach: ReturnType<typeof getCommunityNewsletterAudienceReach>;
    setCommunityNewsletterMemberView: ReturnType<typeof setCommunityNewsletterMemberView>;
    getNewsletterSubscription: ReturnType<typeof getNewsletterSubscription>;
    unsubscribeFromNewsletter: ReturnType<typeof unsubscribeFromNewsletter>;
    resubscribeToNewsletter: ReturnType<typeof resubscribeToNewsletter>;
    setNewsletterSubscription: ReturnType<typeof setNewsletterSubscription>;
    getCommunityNewsletters: ReturnType<
        typeof getCommunityNewsletters
    >;
    getCommunityNewsletterAudienceSize: ReturnType<
        typeof getCommunityNewsletterAudienceSize
    >;
    previewCommunityNewsletter: ReturnType<
        typeof previewCommunityNewsletter
    >;
    sendCommunityNewsletter: ReturnType<typeof sendCommunityNewsletter>;
    getCommunityCalendarEvents: ReturnType<typeof getCommunityCalendarEvents>;
    getCommunityEvents: ReturnType<typeof getCommunityEvents>;
    createCommunityMembershipTier: ReturnType<
        typeof createCommunityMembershipTier
    >;
    updateCommunityMembershipTier: ReturnType<
        typeof updateCommunityMembershipTier
    >;
    deleteCommunityMembershipTier: ReturnType<
        typeof deleteCommunityMembershipTier
    >;
    getCommunityMembershipTiers: ReturnType<
        typeof getCommunityMembershipTiers
    >;
    submitCommunityMembershipRequest: ReturnType<
        typeof submitCommunityMembershipRequest
    >;
    getCommunityMembershipRequests: ReturnType<
        typeof getCommunityMembershipRequests
    >;
    acceptCommunityMembershipRequest: ReturnType<
        typeof acceptCommunityMembershipRequest
    >;
    rejectCommunityMembershipRequest: ReturnType<
        typeof rejectCommunityMembershipRequest
    >;
    cancelCommunityMembershipRequest: ReturnType<
        typeof cancelCommunityMembershipRequest
    >;
    modifyActiveMembershipSubscription: ReturnType<
        typeof modifyActiveMembershipSubscription
    >;
    renewPastDueMembershipSubscription: ReturnType<
        typeof renewPastDueMembershipSubscription
    >;
    createMembershipPaymentLink: ReturnType<
        typeof createMembershipPaymentLink
    >;
    previewCommunityCoupon: ReturnType<
        typeof previewCommunityCoupon
    >;
    getCommunityCoupons: ReturnType<typeof getCommunityCoupons>;
    cancelMembershipPaymentLink: ReturnType<
        typeof cancelMembershipPaymentLink
    >;
    startMembershipSubscriptionCardSetup: ReturnType<
        typeof startMembershipSubscriptionCardSetup
    >;
    startMembershipSubscriptionLightningInvoice: ReturnType<
        typeof startMembershipSubscriptionLightningInvoice
    >;
    startMembershipSubscriptionOnchainPayment: ReturnType<
        typeof startMembershipSubscriptionOnchainPayment
    >;
    startMembershipSubscriptionOfflinePayment: ReturnType<
        typeof startMembershipSubscriptionOfflinePayment
    >;
    submitOfflineMembershipPayment: ReturnType<
        typeof submitOfflineMembershipPayment
    >;
    confirmOfflineMembershipPayment: ReturnType<
        typeof confirmOfflineMembershipPayment
    >;
    rejectOfflineMembershipPayment: ReturnType<
        typeof rejectOfflineMembershipPayment
    >;
    getMembershipSubscription: ReturnType<
        typeof getMembershipSubscription
    >;
    getMembershipSubscriptionPayments: ReturnType<
        typeof getMembershipSubscriptionPayments
    >;
    createMembershipSubscriptionRefund: ReturnType<
        typeof createMembershipSubscriptionRefund
    >;
    getMembershipSubscriptionRefundFeeEstimation: ReturnType<
        typeof getMembershipSubscriptionRefundFeeEstimation
    >;
    getUserCommunityMembershipPayments: ReturnType<
        typeof getUserCommunityMembershipPayments
    >;
    getCommunityWallet: ReturnType<typeof getCommunityWallet>;
    getCommunityFinancialSummary: ReturnType<
        typeof getCommunityFinancialSummary
    >;
    getCommunityFinancialTransactions: ReturnType<
        typeof getCommunityFinancialTransactions
    >;
    getCommunityMemberTransactions: ReturnType<
        typeof getCommunityMemberTransactions
    >;
    getUserCommunityMembershipRequests: ReturnType<
        typeof getUserCommunityMembershipRequests
    >;
    getUserCommunityMemberships: ReturnType<
        typeof getUserCommunityMemberships
    >;

    private constructor(
        public readonly rest_api_url: URL,
        public readonly relay_url: string,
        public readonly aws_cdn_url: URL,
        public readonly getJwt: func_GetJwt,
        public readonly getNostrSigner: func_GetNostrSigner,
    ) {
        this.getTimezoneInfo = getTimezoneInfo(rest_api_url);
        this.getAllThemes = getAllThemes(rest_api_url);

        this.getUserOnboardingProfile = getUserOnboardingProfile(
            rest_api_url,
            getJwt,
        );
        this.setHostFlag = setHostFlag(rest_api_url, getJwt);

        this._getPlaceNames = getPlaceNames(rest_api_url);
        this._getAllPlaceRegionCountryNames = getAllPlaceRegionCountryNames(rest_api_url);
        this._getPlaceByOsmRef = getPlaceByOsmRef(rest_api_url);
        this._getPlaceById = getPlaceById(rest_api_url);
        this._getPlaces = getPlaces(rest_api_url);
        this._getPlace = getPlace(rest_api_url);
        this.getAccountPlaceRoles = getAccountPlaceRoles(rest_api_url);
        this.getPlaceNotes = getPlaceNotes(rest_api_url);
        this.getPlaceMetrics = getPlaceMetrics(rest_api_url);
        this.getPlaceChats = getPlaceChats(rest_api_url);
        this.getPlaceCategoryScores = getPlaceCategoryScores(rest_api_url);
        this.getPlaceEvent = getPlaceEvent(rest_api_url);
        this.getPlaceGalleryImages = getPlaceGalleryImages(rest_api_url);
        this.postPlaceGalleryImage = postPlaceGalleryImage(rest_api_url, getJwt);
        this.deletePlaceGalleryImage = deletePlaceGalleryImage(
            rest_api_url,
            getJwt,
        );

        this.getRegion = getRegion(rest_api_url);
        this.getBrands = getBrands(rest_api_url);
        this.getExchangeRate = getExchangeRate(rest_api_url);
        // Event details
        this.getEvents = getEvents(rest_api_url, getJwt);
        this.getEventCalendars = getEventCalendars(rest_api_url);
        this.getLinkableCalendarsForEvent = getLinkableCalendarsForEvent(rest_api_url, getJwt);
        this.getEventRsvps = getEventRsvps(rest_api_url, getJwt);
        this.getEventUserPermission = getEventUserPermission(rest_api_url, getJwt);
        this.getEventAttendees = getEventAttendees(rest_api_url, getJwt);
        this.getPublicEventRsvps = getPublicEventRsvps(rest_api_url, getJwt);
        this.updateRsvpStatus = updateRsvpStatus(rest_api_url, getJwt);
        this.acceptRsvp = acceptRsvp(rest_api_url, getJwt);
        this.rejectRsvp = rejectRsvp(rest_api_url, getJwt);
        this.declineRsvp = declineRsvp(rest_api_url, getJwt);
        this.getAccountEventTickets = getAccountEventTickets(rest_api_url, getJwt);
        this.getRandomizedEvents = getRandomizedEvents(rest_api_url, getJwt);
        this.getPopularEvents = getPopularEvents(rest_api_url, getJwt);
        this.getNewestEvents = getNewestEvents(rest_api_url, getJwt);
        this.getFeaturedEvents = getFeaturedEvents(rest_api_url, getJwt);
        this.getNearbyEvents = getNearbyEvents(rest_api_url, getJwt);
        this.getRecommendedEvents = getRecommendedEvents(rest_api_url, getJwt);
        this.getEventDetails = getEventDetails(rest_api_url, getJwt);
        this.getEventDiscussionReactions = getEventDiscussionReactions(rest_api_url, getJwt);
        this.getPublicTicketDetails = getPublicTicketDetails(rest_api_url, getJwt);

        // Check username availability in satlantis

        this.checkUsernameAvailabilityInSatlantis = checkUsernameAvailabilityInSatlantis(rest_api_url);

        // Calendar Events
        this.getEventById = getEventById(rest_api_url);
        this.getPlaceCalendarEvents = getPlaceCalendarEvents(rest_api_url, getJwt);
        this.deletePlaceCalendarEvent = deletePlaceCalendarEvent(
            rest_api_url,
            getJwt,
        );
        this.deletePlaceCalendarEventById = deletePlaceCalendarEventById(
            rest_api_url,
            getJwt,
        );

        this.postPlaceCalendarEvent = postPlaceCalendarEvent(rest_api_url, getJwt);
        this.createEventInCalendar = createEventInCalendar(rest_api_url, getJwt);
        this.updateEventInCalendar = updateEventInCalendar(rest_api_url, getJwt);
        this.getEventInCalendarSettings = getEventInCalendarSettings(rest_api_url, getJwt);
        this.postCalendarEventRSVP = postCalendarEventRSVP(
            rest_api_url,
            getJwt,
            getNostrSigner,
        );
        this.postCalendarEventAnnouncementV2 = postCalendarEventAnnouncementV2(
            rest_api_url,
            getJwt,
        );
        this.deleteAnnouncement = deleteAnnouncement(rest_api_url, getJwt);
        this.getAnnouncement = getAnnouncement(rest_api_url, getJwt);
        this.getAnnouncementDeliveries = getAnnouncementDeliveries(rest_api_url, getJwt);
        this.getEventSurveys = getEventSurveys(rest_api_url, getJwt);
        this.createEventSurvey = createEventSurvey(rest_api_url, getJwt);
        this.updateEventSurvey = updateEventSurvey(rest_api_url, getJwt);
        this.deleteEventSurvey = deleteEventSurvey(rest_api_url, getJwt);
        this.sendEventSurveyPreview = sendEventSurveyPreview(rest_api_url, getJwt);
        this.sendEventSurvey = sendEventSurvey(rest_api_url, getJwt);
        this.setEventSurveyClosed = setEventSurveyClosed(rest_api_url, getJwt);
        this.getEventSurveyResults = getEventSurveyResults(rest_api_url, getJwt);
        this.getEventInvitations = getEventInvitations(rest_api_url, getJwt);
        this.getEventInvitation = getEventInvitation(rest_api_url, getJwt);
        this.getPublicEventSurvey = getPublicEventSurvey(rest_api_url);
        this.submitPublicEventSurveyResponse = submitPublicEventSurveyResponse(rest_api_url);
        this.savePublicEventSurveyRating = savePublicEventSurveyRating(rest_api_url);
        this.setAnnouncementDiscussion = setAnnouncementDiscussion(rest_api_url, getJwt);
        this.putAnnouncementContent = putAnnouncementContent(rest_api_url, getJwt);
        this.putEventDiscussionNote = putEventDiscussionNote(rest_api_url, getJwt);
        this.getCalendarEventNostrDraft = getCalendarEventNostrDraft(rest_api_url, getJwt);
        this.putCalendarEventNostrVersion = putCalendarEventNostrVersion(rest_api_url, getJwt);
        this.putCalendarEventOwner = putCalendarEventOwner(rest_api_url, getJwt);
        this.republishAnnouncement = republishAnnouncement(rest_api_url, getJwt);
        this.sendAnnouncementPreview = sendAnnouncementPreview(
            rest_api_url,
            getJwt,
        );
        this.postCalendarEventNote = postCalendarEventNote(rest_api_url, getJwt);
        this.postEventDiscussionReaction = postEventDiscussionReaction(rest_api_url, getJwt);
        this.putUpdateCalendarEvent = putUpdateCalendarEvent(rest_api_url, getJwt);
        this.relistCalendarEvent = relistCalendarEvent(rest_api_url, getJwt);
        this.unlistCalendarEvent = unlistCalendarEvent(rest_api_url, getJwt);
        this.hideAttendeesCalendarEvent = hideAttendeesCalendarEvent(rest_api_url, getJwt);
        this.setEventTheme = setEventTheme(rest_api_url, getJwt);
        this.setEventFontStyle = setEventFontStyle(rest_api_url, getJwt);
        this.setEventSpeakersTitle = setEventSpeakersTitle(rest_api_url, getJwt);
        this.setEventBackgroundTexture = setEventBackgroundTexture(rest_api_url, getJwt);
        this.unhideAttendeesCalendarEvent = unhideAttendeesCalendarEvent(rest_api_url, getJwt);
        this.hideLocationCalendarEvent = hideLocationCalendarEvent(rest_api_url, getJwt);
        this.unhideLocationCalendarEvent = unhideLocationCalendarEvent(rest_api_url, getJwt);
        this.respondCalendarEventCohostInvitation = respondCalendarEventCohostInvitation(
            rest_api_url,
            getJwt,
        );
        this.updateCalendarEventCohostRole = updateCalendarEventCohostRole(
            rest_api_url,
            getJwt,
        );
        this.removeCalendarEventCohost = removeCalendarEventCohost(
            rest_api_url,
            getJwt,
        );
        this.getAccountCalendarEvents = getAccountCalendarEvents(rest_api_url);
        this.getCalendarEventTypes = getCalendarEventTypes(rest_api_url);
        this.downloadCalendarEventAttendees = downloadCalendarEventAttendees(
            rest_api_url,
            getJwt,
        );
        this.downloadCalendarEventIcsFile = downloadCalendarEventIcsFile(
            rest_api_url,
            getJwt,
        );
        this.saveRegistrationQuestions = saveRegistrationQuestions(
            rest_api_url,
            getJwt,
        );
        this.saveRsvpConfirmationMessage = saveRsvpConfirmationMessage(
            rest_api_url,
            getJwt,
        );
        this.sendRsvpConfirmationPreview = sendRsvpConfirmationPreview(
            rest_api_url,
            getJwt,
        );
        this.unmarkCalendarEventAsFeatured = unmarkCalendarEventAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.markCalendarEventAsFeatured = markCalendarEventAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.inviteAttendees = inviteAttendees(rest_api_url, getJwt);
        this.inviteEventGuests = inviteEventGuests(rest_api_url, getJwt);
        this.inviteEventGuestsCSV = inviteEventGuestsCSV(rest_api_url, getJwt);
        this.sendInviteAttendeesPreview = sendInviteAttendeesPreview(rest_api_url, getJwt);
        this.createEventCoupon = createEventCoupon(rest_api_url, getJwt);
        this.updateEventCoupon = updateEventCoupon(rest_api_url, getJwt);
        this.deleteEventCoupon = deleteEventCoupon(rest_api_url, getJwt);
        this.getEventCouponByCode = getEventCouponByCode(rest_api_url);
        this.getEventCoupons = getEventCoupons(rest_api_url, getJwt);
        this.getPlanCoupons = getPlanCoupons(rest_api_url, getJwt);
        this.previewEventCoupon = previewEventCoupon(rest_api_url, getJwt);
        this.createEventTicketType = createEventTicketType(rest_api_url, getJwt);
        this.updateEventTicketType = updateEventTicketType(rest_api_url, getJwt);
        this.updateEventTicketStatus = updateEventTicketStatus(
            rest_api_url,
            getJwt,
        );
        this.cancelEventTicket = cancelEventTicket(rest_api_url, getJwt);
        this.cancelOwnEventTicket = cancelOwnEventTicket(rest_api_url, getJwt);
        this.refundEventTicket = refundEventTicket(rest_api_url, getJwt);
        this.changeTicketType = changeTicketType(rest_api_url, getJwt);
        this.deleteEventTicketType = deleteEventTicketType(rest_api_url, getJwt);
        this.getEventTicketType = getEventTicketType(rest_api_url, getJwt);
        this.getEventTicketTypes = getEventTicketTypes(rest_api_url, getJwt);
        this.createProduct = createProduct(rest_api_url, getJwt);
        this.getProducts = getProducts(rest_api_url, getJwt);
        this.getProduct = getProduct(rest_api_url, getJwt);
        this.updateProduct = updateProduct(rest_api_url, getJwt);
        this.deleteProduct = deleteProduct(rest_api_url, getJwt);
        this.getEventProducts = getEventProducts(rest_api_url, getJwt);
        this.getEventAddons = getEventAddons(rest_api_url, getJwt);
        this.getEventAddonSales = getEventAddonSales(rest_api_url, getJwt);
        this.getMyEventAddons = getMyEventAddons(rest_api_url, getJwt);
        this.setEventAddonSaleFulfilled = setEventAddonSaleFulfilled(rest_api_url, getJwt);
        this.refundEventAddonSale = refundEventAddonSale(rest_api_url, getJwt);
        this.createDoorAddonOrder = createDoorAddonOrder(rest_api_url, getJwt);
        this.assignGuestAddons = assignGuestAddons(rest_api_url, getJwt);
        this.cancelEventAddonSale = cancelEventAddonSale(rest_api_url, getJwt);
        this.createDoorTicketOrder = createDoorTicketOrder(rest_api_url, getJwt);
        this.createEventAddon = createEventAddon(rest_api_url, getJwt);
        this.updateEventAddon = updateEventAddon(rest_api_url, getJwt);
        this.deleteEventAddon = deleteEventAddon(rest_api_url, getJwt);
        this.purchaseEventTicket = purchaseEventTicket(
            rest_api_url,
            getJwt,
            getNostrSigner,
        );
        this.getEventTicketPaymentStatus = getEventTicketPaymentStatus(rest_api_url);
        this.switchTicketPaymentMethod = switchTicketPaymentMethod(
            rest_api_url,
            getJwt,
        );
        this.payApprovalOrder = payApprovalOrder(rest_api_url, getJwt);
        this.dismissTicketOrder = dismissTicketOrder(rest_api_url, getJwt);
        this.assignTicketToRSVP = assignTicketToRSVP(rest_api_url, getJwt);
        this.addTicketToRsvp = addTicketToRsvp(rest_api_url, getJwt);
        this.removeTicketFromUser = removeTicketFromUser(rest_api_url, getJwt);
        this.refundTicketsInRsvp = refundTicketsInRsvp(rest_api_url, getJwt);
        this.getEventFinancialsSummary = getEventFinancialsSummary(
            rest_api_url,
            getJwt,
        );
        this.getEventAnalytics = getEventAnalytics(rest_api_url, getJwt);
        this.getEventPayments = getEventPayments(rest_api_url, getJwt);
        this.getEventTicketWithdrawalFee = getEventTicketWithdrawalFee(
            rest_api_url,
            getJwt,
        );
        this.getEventFinancialsWithdrawalStatus = getEventFinancialsWithdrawalStatus(rest_api_url, getJwt);
        this.postEventFinancialsWithdraw = postEventFinancialsWithdraw(
            rest_api_url,
            getJwt,
        );
        this.getEventFinancialsWithdrawalFeeEstimations = getEventFinancialsWithdrawalFeeEstimations(
            rest_api_url,
            getJwt,
        );
        this.subscribeToCalendar = subscribeToCalendar(rest_api_url, getJwt);
        this.unsubscribeFromCalendar = unsubscribeFromCalendar(
            rest_api_url,
            getJwt,
        );
        this.isSubscribedToCalendar = isSubscribedToCalendar(rest_api_url, getJwt);
        this.getUserCalendarSubscriptions = getUserCalendarSubscriptions(
            rest_api_url,
            getJwt,
        );
        this.getCalendarSubscribers = getCalendarSubscribers(rest_api_url, getJwt);
        this.getEventsContacts = getEventsContacts(rest_api_url, getJwt);
        this.getUserEventsImages = getUserEventsImages(rest_api_url, getJwt);
        this.getCalendarEventTags = getCalendarEventTags(rest_api_url);
        this.getRecommendedCalendarEventTags = getRecommendedCalendarEventTags(rest_api_url);
        this.generateAiEventDescription = generateAiEventDescription(rest_api_url, getJwt);
        this.createCalendarEventTag = createCalendarEventTag(rest_api_url, getJwt);
        this.getAccountRolesForCalendar = getAccountRolesForCalendar(rest_api_url, getJwt);
        this.GetUserEventsFromCalendar = GetUserEventsFromCalendar(rest_api_url, getJwt);
        this.GetUserPaymentsFromCalendar = GetUserPaymentsFromCalendar(rest_api_url, getJwt);
        this.GetAccountEventsFromCalendar = GetAccountEventsFromCalendar(rest_api_url, getJwt);
        this.GetAccountPaymentsFromCalendar = GetAccountPaymentsFromCalendar(rest_api_url, getJwt);

        // Calendar Event Drafts
        this.createCalendarEventDraft = createCalendarEventDraft(rest_api_url, getJwt);
        this.getCalendarEventDrafts = getCalendarEventDrafts(rest_api_url, getJwt);
        this.getCalendarEventDraftById = getCalendarEventDraftById(rest_api_url, getJwt);
        this.updateCalendarEventDraft = updateCalendarEventDraft(rest_api_url, getJwt);
        this.deleteCalendarEventDraft = deleteCalendarEventDraft(rest_api_url, getJwt);

        // Calendars
        this.getCalendarByID = getCalendarByID(rest_api_url, getJwt);
        this.createCalendar = createCalendar(rest_api_url, getJwt);
        this.editCalendar = editCalendar(rest_api_url, getJwt);
        this.deleteCalendar = deleteCalendar(rest_api_url, getJwt);
        this.addEventToCalendar = addEventToCalendar(rest_api_url, getJwt);
        this.removeEventFromCalendar = removeEventFromCalendar(
            rest_api_url,
            getJwt,
        );
        this.setOfficialCalendarToEvent = setOfficialCalendarToEvent(
            rest_api_url,
            getJwt,
        );
        this.unsetOfficialCalendarFromEvent = unsetOfficialCalendarFromEvent(
            rest_api_url,
            getJwt,
        );
        this.submitEventToCalendar = submitEventToCalendar(rest_api_url, getJwt);
        this.approveEventSubmission = approveEventSubmission(rest_api_url, getJwt);
        this.declineEventSubmission = declineEventSubmission(rest_api_url, getJwt);
        this.getEventSubmissions = getEventSubmissions(rest_api_url, getJwt);
        this.importEventFromUrl = importEventFromUrl(rest_api_url, getJwt);
        this.markCalendarAsFeatured = markCalendarAsFeatured(rest_api_url, getJwt);
        this.unmarkCalendarAsFeatured = unmarkCalendarAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.getFeaturedCalendars = getFeaturedCalendars(rest_api_url);
        this.getNearbyCalendars = getNearbyCalendars(rest_api_url);
        this.getNewestCalendars = getNewestCalendars(rest_api_url);
        this.getPopularCalendars = getPopularCalendars(rest_api_url);
        this.getRecommendedCalendars = getRecommendedCalendars(
            rest_api_url,
            getJwt,
        );
        this.searchCalendars = searchCalendars(rest_api_url);
        this.getCalendarsRandomized = getCalendarsRandomized(rest_api_url);
        this.getEventsFromCalendar = getEventsFromCalendar(rest_api_url, getJwt);
        this.getEventsFromCalendarPaginated = getEventsFromCalendarPaginated(rest_api_url, getJwt);
        this.deleteCalendarEventNote = deleteCalendarEventNote(rest_api_url, getJwt);
        this.inviteContributorToCalendar = inviteContributorToCalendar(rest_api_url, getJwt);
        this.removeContributorFromCalendar = removeContributorFromCalendar(rest_api_url, getJwt);
        this.acceptInvitationToCalendar = acceptInvitationToCalendar(rest_api_url, getJwt);
        this.declineInvitationToCalendar = declineInvitationToCalendar(rest_api_url, getJwt);
        this.canEditCalendar = canEditCalendar(rest_api_url, getJwt);

        // Account
        this._getAccount = getAccount(rest_api_url, getJwt);
        this._getAccountFollowings = getAccountFollowings(rest_api_url);
        this._getAccountFollowers = getAccountFollowers(rest_api_url);
        this.getAccountsBySearch = getAccountsBySearch(rest_api_url, getJwt);
        this.getAccountDTO = getAccountDTO(rest_api_url, getJwt);
        this.searchAccountViaEmail = searchAccountViaEmail(rest_api_url, getJwt);
        this.getCalendarEventCohosts = getCalendarEventCohosts(rest_api_url, getJwt);
        this.sendCohostEmailInviteToCalendarEvent = sendCohostEmailInviteToCalendarEvent(
            rest_api_url,
            getJwt,
        );
        this.removeCohostFromCalendarEvent = removeCohostFromCalendarEvent(
            rest_api_url,
            getJwt,
        );
        this.getCalendarEventSpeakers = getCalendarEventSpeakers(rest_api_url, getJwt);
        this.inviteSpeakersToCalendarEvent = inviteSpeakersToCalendarEvent(rest_api_url, getJwt);
        this.respondCalendarEventSpeakerInvitation = respondCalendarEventSpeakerInvitation(
            rest_api_url,
            getJwt,
        );
        this.removeSpeakerFromCalendarEvent = removeSpeakerFromCalendarEvent(rest_api_url, getJwt);
        this.updateCalendarEventSpeaker = updateCalendarEventSpeaker(rest_api_url, getJwt);
        this.orderCalendarEventSpeakers = orderCalendarEventSpeakers(rest_api_url, getJwt);
        this.getCalendarsByAccount = getCalendarsByAccount(rest_api_url, getJwt);
        this.getAccountCalendarSubscriptions = getAccountCalendarSubscriptions(rest_api_url);
        this.getUserCalendars = getUserCalendars(rest_api_url, getJwt);
        this.getEventsByAccount = getEventsByAccount(rest_api_url, getJwt);
        this.getAllUserEvents = getAllUserEvents(rest_api_url, getJwt);
        this.createAccount = createAccount(rest_api_url);
        this.updateAccount = updateAccount(rest_api_url, getJwt);
        this.deleteAccount = deleteAccount(rest_api_url, getJwt, getNostrSigner);
        this._blackListAccount = blacklistAccount(rest_api_url, getJwt);
        this.blacklistAccountWithNpub = blacklistAccount(rest_api_url, getJwt);
        this.unblacklistAccount = unblacklistAccount(rest_api_url, getJwt);
        this.getBlacklistedAccounts = getBlacklistedAccounts(rest_api_url, getJwt);
        this.getUserFollowers = getUserFollowers(rest_api_url, getJwt);

        this.getNotesOfPubkey = getNotesOfPubkey(rest_api_url);
        this.getNoteReactionsById = getNoteReactionsById(rest_api_url);
        this.getNoteCommentsById = getNoteCommentsById(rest_api_url);
        this.getNotes = getNotes(rest_api_url, getJwt);
        this.buildGlobalFeed = buildGlobalFeed(rest_api_url, getJwt);
        this.getNote = getNote(rest_api_url);
        this.getNoteByNostrId = getNoteByNostrId(rest_api_url);
        this.getIpInfo = getIpInfo(rest_api_url);
        this.getAccountActivities = getAccountActivities(rest_api_url);
        this.getUserActivities = getUserActivities(rest_api_url, getJwt);
        this.getUserTodos = getUserTodos(rest_api_url, getJwt);
        this.updateAdditionalPictures = updateAdditionalPictures(
            rest_api_url,
            getJwt,
        );
        this.getCommunityBanners = getCommunityBanners(rest_api_url);
        this.getSystemBanners = getSystemBanners(rest_api_url);
        this.getSystemVersion = getSystemVersion(rest_api_url);

        // Premium
        this.getPlans = getPlans(rest_api_url, getJwt);
        this.createPlan = createPlan(rest_api_url, getJwt);
        this.updatePlan = updatePlan(rest_api_url, getJwt);
        this.getUserPlan = getUserPlan(rest_api_url, getJwt);
        this.getUserPlanUsage = getUserPlanUsage(rest_api_url, getJwt);
        this.previewPlanCoupon = previewPlanCoupon(rest_api_url, getJwt);
        this.subscribeToPlan = subscribeToPlan(rest_api_url, getJwt);
        this.cancelScheduledPlanChange = cancelScheduledPlanChange(rest_api_url, getJwt);
        this.modifyPlanSubscription = modifyPlanSubscription(rest_api_url, getJwt);
        this.startPlanCardSetup = startPlanCardSetup(rest_api_url, getJwt);
        this.confirmPlanCardSetup = confirmPlanCardSetup(rest_api_url, getJwt);
        this.startPlanLightningInvoice = startPlanLightningInvoice(rest_api_url, getJwt);
        this.startPlanOnchainPayment = startPlanOnchainPayment(rest_api_url, getJwt);
        this.getPlanPaymentStatus = getPlanPaymentStatus(rest_api_url, getJwt);

        // Notifications
        this.getNotifications = getNotifications(rest_api_url, getJwt);

        // Wallet
        this.getWallet = getWallet(rest_api_url, getJwt);
        this.createReceiveInvoice = createReceiveInvoice(rest_api_url, getJwt);
        this.sendPayment = sendPayment(rest_api_url, getJwt);
        this.estimatePaymentFee = estimatePaymentFee(rest_api_url, getJwt);
        this.checkLightningAddress = checkLightningAddress(rest_api_url, getJwt);
        this.getTransactionHistory = getTransactionHistory(rest_api_url, getJwt);
        this.getTransactionDetails = getTransactionDetails(rest_api_url, getJwt);
        this.decodeInvoice = decodeInvoice(rest_api_url, getJwt);
        this.getWalletExchangeRate = getWalletExchangeRate(rest_api_url, getJwt);
        this.getContacts = getContacts(rest_api_url, getJwt);
        this.createContact = createContact(rest_api_url, getJwt);
        this.getContact = getContact(rest_api_url, getJwt);
        this.updateContact = updateContact(rest_api_url, getJwt);
        this.deleteContact = deleteContact(rest_api_url, getJwt);
        this.getLightningContacts = getLightningContacts(rest_api_url, getJwt);
        // Created with an address, so the contact comes back with one.
        this.createLightningContact = this.createContact as typeof this.createLightningContact;
        this.getLightningContact = this.getContact;
        this.updateLightningContact = this.updateContact;
        this.deleteLightningContact = this.deleteContact;

        // Event Wallet
        this.getEventWallets = getEventWallets(rest_api_url, getJwt);
        this.getEventWallet = getEventWallet(rest_api_url, getJwt);
        this.createEventReceiveInvoice = createEventReceiveInvoice(rest_api_url, getJwt);
        this.sendEventPayment = sendEventPayment(rest_api_url, getJwt);
        this.bulkSendEventPayment = bulkSendEventPayment(rest_api_url, getJwt);
        this.estimateEventPaymentFee = estimateEventPaymentFee(rest_api_url, getJwt);
        this.getEventTransactionHistory = getEventTransactionHistory(rest_api_url, getJwt);
        this.getEventTransactionDetails = getEventTransactionDetails(rest_api_url, getJwt);
        this.decodeEventInvoice = decodeEventInvoice(rest_api_url, getJwt);
        this.updateEventWalletLightningAddress = updateEventWalletLightningAddress(rest_api_url, getJwt);

        // Community Wallet
        this.getCommunityWallets = getCommunityWallets(rest_api_url, getJwt);
        this.createCommunityReceiveInvoice = createCommunityReceiveInvoice(rest_api_url, getJwt);
        this.sendCommunityPayment = sendCommunityPayment(rest_api_url, getJwt);
        this.estimateCommunityPaymentFee = estimateCommunityPaymentFee(rest_api_url, getJwt);
        this.getCommunityTransactionHistory = getCommunityTransactionHistory(rest_api_url, getJwt);
        this.getCommunityTransactionDetails = getCommunityTransactionDetails(rest_api_url, getJwt);
        this.decodeCommunityInvoice = decodeCommunityInvoice(rest_api_url, getJwt);
        this.updateCommunityWalletLightningAddress = updateCommunityWalletLightningAddress(
            rest_api_url,
            getJwt,
        );

        // Location
        this.getLocationsWithinBoundingBox = getLocationsWithinBoundingBox(
            rest_api_url,
            getJwt,
        );
        this.suggestLocation = suggestLocation(rest_api_url, getJwt);
        this.suggestDestination = suggestDestination(rest_api_url, getJwt);
        this.getNearbyDestinations = getNearbyDestinations(rest_api_url);
        this.getLocationByID = getLocation(rest_api_url);
        this.getLocationByGoogleId = getLocationByGoogleId(rest_api_url);
        this.getLocationsByPlaceID = getLocationsByPlaceID(rest_api_url, getJwt);
        this.getNearbyLocations = getNearbyLocations(rest_api_url, getJwt);
        this.updateLocation = updateLocation(rest_api_url, getJwt);
        this.getLocationOwner = getLocationOwner(rest_api_url);
        this.getLocationGalleryImages = getLocationGalleryImages(rest_api_url);
        this._postLocationGalleryImage = postLocationGalleryImage(
            rest_api_url,
            getJwt,
        );
        this.updateLocationGalleryImage = updateLocationGalleryImage(
            rest_api_url,
            getJwt,
        );
        this.getGlobalLocations = getGlobalLocations(rest_api_url, getJwt);
        this.deleteLocationGalleryImage = deleteLocationGalleryImage(
            rest_api_url,
            getJwt,
        );
        this.promoteLocationGalleryImageToBanner = promoteLocationGalleryImageToBanner(rest_api_url, getJwt);
        this.getLocationsByPlaceIDRandomized = getLocationsByPlaceIDRandomized(rest_api_url);
        this.getLocationLinks = getLocationLinks(rest_api_url);
        this.getAccountRolesForLocation = getAccountRolesForLocation(rest_api_url);
        this.getRecommendedLocations = getRecommendedLocations(
            rest_api_url,
            getJwt,
        );
        this.getRecommendedLocationsGlobal = getRecommendedLocationsGlobal(
            rest_api_url,
            getJwt,
        );
        this.getRecommendedPlaces = getRecommendedPlaces(rest_api_url, getJwt);
        this.getRandomizedPlaces = getRandomizedPlaces(rest_api_url);
        this.getNewestPlaces = getNewestPlaces(rest_api_url);
        this.getLocationTagsByPlaceID = getLocationTagsByPlaceID(rest_api_url);
        this.getLocationTagsV2 = getLocationTagsV2(rest_api_url);
        this.getSimilarLocations = getSimilarLocations(rest_api_url);
        this.mapUserToDestination = mapUserToDestination(rest_api_url);
        this.reportLocation = reportLocation(rest_api_url, this.getJwt);

        // Address
        this.addressLookup = addressLookup(rest_api_url);
        this.getCoordinatesByAddress = getCoordinatesByAddress(rest_api_url);
        this.getCoordinatesByGoogleId = getCoordinatesByGoogleId(rest_api_url);

        // Authed APIs
        this.getUserAccount = getUserAccount(rest_api_url, this.getJwt);
        this.getTicketAppleWalletData = getTicketAppleWalletData(rest_api_url, this.getJwt);
        this.getTicketGoogleWalletData = getTicketGoogleWalletData(rest_api_url, this.getJwt);
        this.removeAccountRole = removeAccountRole(
            rest_api_url,
            this.getJwt,
            this.getNostrSigner,
        );
        this.addAccountRole = addAccountRole(
            rest_api_url,
            this.getJwt,
            this.getNostrSigner,
        );
        this.saveDeviceInfo = saveDeviceInfo(rest_api_url, this.getJwt);
        this.getFollowedByAccounts = getFollowedByAccounts(
            rest_api_url,
            this.getJwt,
        );
        this.reportContent = reportContent(rest_api_url, this.getJwt);
        this.followTierZeroPlaces = followTierZeroPlaces(rest_api_url, this.getJwt);
        this.blockAccount = blockAccount(rest_api_url, this.getJwt);
        this.unblockAccount = unblockAccount(rest_api_url, this.getJwt);
        this.muteAccount = muteAccount(rest_api_url, this.getJwt);
        this.unmuteAccount = unmuteAccount(rest_api_url, this.getJwt);
        this.checkBlockStatus = checkBlockStatus(rest_api_url, this.getJwt);
        this.getBlockedAccounts = getBlockedAccounts(rest_api_url, this.getJwt);
        this.getMutedAccounts = getMutedAccounts(rest_api_url, this.getJwt);
        this.updateAccountFollowingList = updateAccountFollowingList(
            rest_api_url,
            this.getJwt,
            this.getNostrSigner,
        );
        this.presign = presign(rest_api_url, getJwt);
        this.postReaction = postReaction(rest_api_url, this.getJwt);
        this.recordNotesAsSeen = recordNotesAsSeen(rest_api_url, this.getJwt);
        this._postNote = postNote(rest_api_url, this.getJwt);
        this.deleteNote = deleteNote(rest_api_url, this.getJwt);
        this.signEvent = signEvent(rest_api_url, getJwt);
        this.updatePlace = updatePlace(rest_api_url, this.getJwt);
        this.setPlacesActive = setPlacesActive(rest_api_url, this.getJwt);
        this.adminUpdatePlace = adminUpdatePlace(rest_api_url, this.getJwt);
        this.getPlaceUsage = getPlaceUsage(rest_api_url, this.getJwt);
        this.deletePlaces = deletePlaces(rest_api_url, this.getJwt);

        // sign-in / sign-up
        this.login = login(rest_api_url);
        this.loginNostr = loginNostr(rest_api_url);
        this.initiatePasswordReset = initiatePasswordReset(this.rest_api_url);
        this.resetPassword = resetPassword(this.rest_api_url);
        this.resendEmailVerification = resendEmailVerification(
            this.rest_api_url,
            getJwt,
        );
        this.setEmailAndSendOTP = setEmailAndSendOTP(this.rest_api_url, getJwt);
        this.updateAccountEmail = updateAccountEmail(this.rest_api_url, getJwt);
        this.getAccountPrivateKey = getAccountPrivateKey(this.rest_api_url, getJwt);
        this.verifyEmail = verifyEmail(this.rest_api_url);
        this.createInterests = createInterests(this.rest_api_url, this.getJwt);
        this.getAccountInterests = getAccountInterests(this.rest_api_url);
        this.getRecommendedFollows = getRecommendedFollows(
            this.rest_api_url,
            this.getJwt,
        );
        this.getInterests = getInterests(this.rest_api_url);
        this.getInterestImages = getInterestImages(this.rest_api_url);
        this.searchInterestImages = searchInterestImages(this.rest_api_url);
        this.sendOTP = sendOTP(this.rest_api_url);
        this.verifyOTP = verifyOTP(this.rest_api_url);
        this.authApple = authApple(this.rest_api_url);
        this.authGoogle = authGoogle(this.rest_api_url);
        this.authWhop = authWhop(this.rest_api_url);
        this.sendEventSignup = sendEventSignup(this.rest_api_url);

        //
        this.postAmbassadorInquiry = postAmbassadorInquiry(
            rest_api_url,
            getJwt,
            getNostrSigner,
        );

        /**
         * COLLECTIONS.
         */
        // GET COLLECTION.
        this.getCollectionById = getCollectionById(rest_api_url, getJwt);

        // COLLECTION CRUD.
        this.createCollection = createCollection(rest_api_url, getJwt);
        this.editCollection = editCollection(rest_api_url, getJwt);
        this.markCollectionAsFeatured = markCollectionAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.unmarkCollectionAsFeatured = unmarkCollectionAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.deleteCollection = deleteCollection(rest_api_url, getJwt);

        // MANAGE COLLECTION LOCATIONS.
        this.addLocationToCollections = addLocationToCollections(
            rest_api_url,
            getJwt,
        );
        this.removeLocationFromCollections = removeLocationFromCollections(
            rest_api_url,
            getJwt,
        );
        this.updateLocationCollections = updateLocationCollections(
            rest_api_url,
            getJwt,
        );
        this.updateCollectionLocation = updateCollectionLocation(
            rest_api_url,
            getJwt,
        );

        // SEARCH & DISCOVERY.
        this.searchCollections = searchCollections(rest_api_url);
        this.getNewestCollections = getNewestCollections(rest_api_url);
        this.getPopularCollections = getPopularCollections(rest_api_url);
        this.getRecommendedCollections = getRecommendedCollections(
            rest_api_url,
            getJwt,
        );
        this.getCollectors = getCollectors(rest_api_url);
        this.getFeaturedCollections = getFeaturedCollections(rest_api_url);

        // ACCOUNT COLLECTIONS.
        this.getUserCollections = getUserCollections(rest_api_url, getJwt);
        this.getUserCollectionsForLocation = getUserCollectionsForLocation(
            rest_api_url,
            getJwt,
        );
        this.getAccountCollections = getAccountCollections(rest_api_url);

        // SAVE COLLECTIONS.
        this.saveCollection = saveCollection(rest_api_url, getJwt);
        this.unsaveCollection = unsaveCollection(rest_api_url, getJwt);
        this.getCollectionSaves = getCollectionSaves(rest_api_url, getJwt);

        // SHARING & COLLABORATION.
        this.getCollectionViewers = getCollectionViewers(rest_api_url, getJwt);
        this.addViewerToCollection = addViewerToCollection(rest_api_url, getJwt);
        this.removeViewerFromCollection = removeViewerFromCollection(
            rest_api_url,
            getJwt,
        );
        this.inviteContributorToCollection = inviteContributorToCollection(
            rest_api_url,
            getJwt,
        );
        this.acceptInvitationToCollection = acceptInvitationToCollection(
            rest_api_url,
            getJwt,
        );
        this.declineInvitationToCollection = declineInvitationToCollection(
            rest_api_url,
            getJwt,
        );
        this.removeContributorFromCollection = removeContributorFromCollection(
            rest_api_url,
            getJwt,
        );
        this.canEditCollection = canEditCollection(rest_api_url, getJwt);

        // IMPORT GOOGLE MAPS COLLECTION.
        this.importGoogleMapsCollection = importGoogleMapsCollection(
            rest_api_url,
            getJwt,
        );

        // ACCOUNT SEARCH.
        // Account Search.
        this.getAccountById = getAccountById(rest_api_url);

        this.getVanityPathMapping = getVanityPathMapping(rest_api_url);

        // Event Ticket Order / Refunds
        this.getEventUserFinancialTimeline = getEventUserFinancialTimeline(
            rest_api_url,
            getJwt,
        );
        this.getSingleOrderHistory = getSingleOrderHistory(rest_api_url, getJwt);
        this.refundOrder = refundOrder(rest_api_url, getJwt);
        this.getRefundStatus = getRefundStatus(rest_api_url, getJwt);
        this.getRefundFeeEstimation = getRefundFeeEstimation(rest_api_url, getJwt);

        // Personas
        this.getPersonas = getPersonas(rest_api_url);
        this.updateUserPersonas = updateUserPersonas(rest_api_url, getJwt);

        // Stripe
        this.connectStripeAccount = connectStripeAccount(rest_api_url, getJwt);
        this.disconnectStripeAccount = disconnectStripeAccount(rest_api_url, getJwt);
        this.getAllStripeAccounts = getAllStripeAccounts(rest_api_url, getJwt);
        this.setDefaultStripeAccount = setDefaultStripeAccount(rest_api_url, getJwt);
        this.linkStripeAccountToEvent = linkStripeAccountToEvent(rest_api_url, getJwt);

        // PayWay — step1/step3/finalize are public; the order code is the capability.
        this.paywayStep1 = paywayStep1(rest_api_url);
        this.paywayStep3 = paywayStep3(rest_api_url);
        this.paywayFinalize = paywayFinalize(rest_api_url);
        this.paywayVoidOrder = paywayVoidOrder(rest_api_url, getJwt);

        // Community Stripe
        this.getCommunityStripeStatus = getCommunityStripeStatus(rest_api_url, getJwt);
        this.connectCommunityStripeAccount = connectCommunityStripeAccount(rest_api_url, getJwt);
        this.linkStripeAccountToCommunity = linkStripeAccountToCommunity(rest_api_url, getJwt);
        this.unlinkStripeAccountFromCommunity = unlinkStripeAccountFromCommunity(
            rest_api_url,
            getJwt,
        );

        // Community
        this.createCommunity = createCommunity(rest_api_url, getJwt);
        this.updateCommunity = updateCommunity(rest_api_url, getJwt);
        this.changeCommunityCurrency = changeCommunityCurrency(rest_api_url, getJwt);
        this.deleteCommunity = deleteCommunity(rest_api_url, getJwt);
        this.searchCommunities = searchCommunities(rest_api_url, getJwt);
        this.getFeaturedCommunities = getFeaturedCommunities(rest_api_url, getJwt);
        this.getNearbyCommunities = getNearbyCommunities(rest_api_url, getJwt);
        this.getNewestCommunities = getNewestCommunities(rest_api_url, getJwt);
        this.getUserCommunities = getUserCommunities(rest_api_url, getJwt);
        // Public route — no JWT.
        this.getAccountCommunities = getAccountCommunities(rest_api_url);
        this.createCommunityFromCalendar = createCommunityFromCalendar(
            rest_api_url,
            getJwt,
        );
        this.getCommunities = getCommunities(rest_api_url, getJwt);
        this.getCommunityById = getCommunityById(rest_api_url, getJwt);
        this.getCommunityUserPermission = getCommunityUserPermission(rest_api_url, getJwt);
        this.getPublicCommunityAdmins = getPublicCommunityAdmins(rest_api_url);
        this.listCommunityAdmins = listCommunityAdmins(rest_api_url, getJwt);
        this.inviteCommunityAdmin = inviteCommunityAdmin(rest_api_url, getJwt);
        this.acceptCommunityAdminInvitation = acceptCommunityAdminInvitation(rest_api_url, getJwt);
        this.inviteCommunityMembers = inviteCommunityMembers(rest_api_url, getJwt);
        this.inviteCommunityMembersByContacts = inviteCommunityMembersByContacts(
            rest_api_url,
            getJwt,
        );
        this.importCommunityProspectsByContacts = importCommunityProspectsByContacts(
            rest_api_url,
            getJwt,
        );
        this.inviteCommunityMembersCSV = inviteCommunityMembersCSV(rest_api_url, getJwt);
        this.declineCommunityAdminInvitation = declineCommunityAdminInvitation(rest_api_url, getJwt);
        this.listCommunityMembers = listCommunityMembers(rest_api_url, getJwt);
        this.listCommunityMembersAndProspects = listCommunityMembersAndProspects(rest_api_url, getJwt);
        this.downloadCommunityMembersAndProspectsCsv = downloadCommunityMembersAndProspectsCsv(
            rest_api_url,
            getJwt,
        );
        this.listCommunityMembersMini = listCommunityMembersMini(rest_api_url, getJwt);
        this.addMembersToCommunity = addMembersToCommunity(
            rest_api_url,
            getJwt,
        );
        this.removeMembersFromCommunity = removeMembersFromCommunity(
            rest_api_url,
            getJwt,
        );
        this.listBannedCommunityMembers = listBannedCommunityMembers(rest_api_url, getJwt);
        this.unbanCommunityMember = unbanCommunityMember(rest_api_url, getJwt);
        this.updateMemberships = updateMemberships(rest_api_url, getJwt);
        this.getCommunityMember = getCommunityMember(rest_api_url, getJwt);
        this.updateCommunityMember = updateCommunityMember(
            rest_api_url,
            getJwt,
        );
        this.updateCommunityMemberAdminFields = updateCommunityMemberAdminFields(
            rest_api_url,
            getJwt,
        );
        this.getCommunityMemberTimeline = getCommunityMemberTimeline(
            rest_api_url,
            getJwt,
        );
        this.listCommunityProspects = listCommunityProspects(
            rest_api_url,
            getJwt,
        );
        this.addProspectsToCommunity = addProspectsToCommunity(
            rest_api_url,
            getJwt,
        );
        this.removeCommunityAdmins = removeCommunityAdmins(
            rest_api_url,
            getJwt,
        );
        this.linkCalendarToCommunity = linkCalendarToCommunity(
            rest_api_url,
            getJwt,
        );
        this.unlinkCalendarFromCommunity = unlinkCalendarFromCommunity(
            rest_api_url,
            getJwt,
        );
        this.markCommunityAsFeatured = markCommunityAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.unmarkCommunityAsFeatured = unmarkCommunityAsFeatured(
            rest_api_url,
            getJwt,
        );
        this.transferCommunityOwnership = transferCommunityOwnership(
            rest_api_url,
            getJwt,
        );
        this.updateCommunityListing = updateCommunityListing(
            rest_api_url,
            getJwt,
        );
        this.addCommunityGalleryImage = addCommunityGalleryImage(
            rest_api_url,
            getJwt,
        );
        this.updateCommunityGalleryImageRank = updateCommunityGalleryImageRank(
            rest_api_url,
            getJwt,
        );
        this.removeCommunityGalleryImage = removeCommunityGalleryImage(
            rest_api_url,
            getJwt,
        );
        this.getCommunityGalleryImages = getCommunityGalleryImages(
            rest_api_url,
            getJwt,
        );
        this.createCommunityNewsletter = createCommunityNewsletter(
            rest_api_url,
            getJwt,
        );
        this.updateCommunityNewsletter = updateCommunityNewsletter(
            rest_api_url,
            getJwt,
        );
        this.deleteCommunityNewsletter = deleteCommunityNewsletter(
            rest_api_url,
            getJwt,
        );
        this.getCommunityNewsletter = getCommunityNewsletter(
            rest_api_url,
            getJwt,
        );
        this.getCommunityNewsletterDeliveries = getCommunityNewsletterDeliveries(
            rest_api_url,
            getJwt,
        );
        this.getCommunityNewsletterAudienceReach = getCommunityNewsletterAudienceReach(
            rest_api_url,
            getJwt,
        );
        this.setCommunityNewsletterMemberView = setCommunityNewsletterMemberView(
            rest_api_url,
            getJwt,
        );
        this.getNewsletterSubscription = getNewsletterSubscription(rest_api_url);
        this.unsubscribeFromNewsletter = unsubscribeFromNewsletter(rest_api_url);
        this.resubscribeToNewsletter = resubscribeToNewsletter(rest_api_url);
        this.setNewsletterSubscription = setNewsletterSubscription(rest_api_url, getJwt);
        this.getCommunityNewsletters = getCommunityNewsletters(
            rest_api_url,
            getJwt,
        );
        this.getCommunityNewsletterAudienceSize = getCommunityNewsletterAudienceSize(
            rest_api_url,
            getJwt,
        );
        this.previewCommunityNewsletter = previewCommunityNewsletter(
            rest_api_url,
            getJwt,
        );
        this.sendCommunityNewsletter = sendCommunityNewsletter(
            rest_api_url,
            getJwt,
        );
        this.getCommunityCalendarEvents = getCommunityCalendarEvents(rest_api_url, getJwt);
        this.getCommunityEvents = getCommunityEvents(rest_api_url);
        this.createCommunityMembershipTier = createCommunityMembershipTier(
            rest_api_url,
            getJwt,
        );
        this.updateCommunityMembershipTier = updateCommunityMembershipTier(
            rest_api_url,
            getJwt,
        );
        this.deleteCommunityMembershipTier = deleteCommunityMembershipTier(
            rest_api_url,
            getJwt,
        );
        this.getCommunityMembershipTiers = getCommunityMembershipTiers(
            rest_api_url,
            getJwt,
        );
        this.submitCommunityMembershipRequest = submitCommunityMembershipRequest(
            rest_api_url,
            getJwt,
        );
        this.getCommunityMembershipRequests = getCommunityMembershipRequests(
            rest_api_url,
            getJwt,
        );
        this.acceptCommunityMembershipRequest = acceptCommunityMembershipRequest(
            rest_api_url,
            getJwt,
        );
        this.rejectCommunityMembershipRequest = rejectCommunityMembershipRequest(
            rest_api_url,
            getJwt,
        );
        this.cancelCommunityMembershipRequest = cancelCommunityMembershipRequest(
            rest_api_url,
            getJwt,
        );
        this.modifyActiveMembershipSubscription = modifyActiveMembershipSubscription(
            rest_api_url,
            getJwt,
        );
        this.renewPastDueMembershipSubscription = renewPastDueMembershipSubscription(
            rest_api_url,
            getJwt,
        );
        this.createMembershipPaymentLink = createMembershipPaymentLink(
            rest_api_url,
            getJwt,
        );
        this.previewCommunityCoupon = previewCommunityCoupon(rest_api_url);
        this.getCommunityCoupons = getCommunityCoupons(rest_api_url, getJwt);
        this.cancelMembershipPaymentLink = cancelMembershipPaymentLink(
            rest_api_url,
            getJwt,
        );
        this.startMembershipSubscriptionCardSetup = startMembershipSubscriptionCardSetup(
            rest_api_url,
            getJwt,
        );
        this.startMembershipSubscriptionLightningInvoice = startMembershipSubscriptionLightningInvoice(
            rest_api_url,
            getJwt,
        );
        this.startMembershipSubscriptionOnchainPayment = startMembershipSubscriptionOnchainPayment(
            rest_api_url,
            getJwt,
        );
        this.startMembershipSubscriptionOfflinePayment = startMembershipSubscriptionOfflinePayment(
            rest_api_url,
            getJwt,
        );
        this.submitOfflineMembershipPayment = submitOfflineMembershipPayment(
            rest_api_url,
            getJwt,
        );
        this.confirmOfflineMembershipPayment = confirmOfflineMembershipPayment(
            rest_api_url,
            getJwt,
        );
        this.rejectOfflineMembershipPayment = rejectOfflineMembershipPayment(
            rest_api_url,
            getJwt,
        );
        this.getMembershipSubscription = getMembershipSubscription(
            rest_api_url,
            getJwt,
        );
        this.getMembershipSubscriptionPayments = getMembershipSubscriptionPayments(
            rest_api_url,
            getJwt,
        );
        this.createMembershipSubscriptionRefund = createMembershipSubscriptionRefund(
            rest_api_url,
            getJwt,
        );
        this.getMembershipSubscriptionRefundFeeEstimation = getMembershipSubscriptionRefundFeeEstimation(
            rest_api_url,
            getJwt,
        );
        this.getUserCommunityMembershipPayments = getUserCommunityMembershipPayments(
            rest_api_url,
            getJwt,
        );
        this.getCommunityWallet = getCommunityWallet(rest_api_url, getJwt);
        this.getCommunityFinancialSummary = getCommunityFinancialSummary(
            rest_api_url,
            getJwt,
        );
        this.getCommunityFinancialTransactions = getCommunityFinancialTransactions(
            rest_api_url,
            getJwt,
        );
        this.getCommunityMemberTransactions = getCommunityMemberTransactions(
            rest_api_url,
            getJwt,
        );
        this.getUserCommunityMembershipRequests = getUserCommunityMembershipRequests(
            rest_api_url,
            getJwt,
        );
        this.getUserCommunityMemberships = getUserCommunityMemberships(
            rest_api_url,
            getJwt,
        );
    }

    static New(args: {
        baseURL: string | URL;
        relay_url: string;
        aws_cdn_url: string | URL;
        getJwt?: () => string;
        getNostrSigner?: func_GetNostrSigner;
    }) {
        const validURL = newURL(args.baseURL);
        if (validURL instanceof Error) {
            return validURL;
        }
        const aws_url = newURL(args.aws_cdn_url);
        if (aws_url instanceof Error) {
            return aws_url;
        }
        if (args.getJwt == undefined) {
            args.getJwt = () => "";
        }
        if (args.getNostrSigner == undefined) {
            args.getNostrSigner = async () => new Error("nostr signer is not provided");
        }
        return new Client(
            validURL,
            args.relay_url,
            aws_url,
            args.getJwt,
            args.getNostrSigner,
        );
    }

    // Place
    getPlaceNames = async () => {
        return await this._getPlaceNames();
    };

    getAllPlaceRegionCountryNames = async () => {
        return await this._getAllPlaceRegionCountryNames();
    };

    getPlaces = async (
        args: {
            filters: {
                name: string;
            };
            limit: number;
            page: number;
            sortColumn: "score" | "id" | "price" | "trending" | "topPicks";
            sortDirection: "desc" | "asc";
            active_only?: boolean;
            include_account_roles?: boolean;
        },
        options?: { useCache: boolean },
    ) => {
        if (options?.useCache) {
            const results = [];
            for (const place of this.places.values()) {
                if (place.name.includes(args.filters.name)) {
                    results.push(place);
                }
            }
            return results;
        }
        const places = await this._getPlaces(args);
        if (places instanceof Error) {
            return places;
        }
        // set cache
        for (const place of places) {
            this.places.set(place.id, place);
        }
        return places;
    };

    getPlacesMinimal = async (args: {
        filters: {
            name: string;
        };
        limit: number;
        page: number;
        sortColumn: "score" | "id" | "price";
        sortDirection: "desc" | "asc";
    }) => {
        const places = await getPlacesMinimal(this.rest_api_url)(args);
        if (places instanceof Error) {
            return places;
        }
        return places;
    };

    getPlaceByOsmRef = async (
        args: { osmRef: string | number },
        options?: { useCache: boolean },
    ) => {
        if (options?.useCache) {
            const place = this.places.get(args.osmRef);
            if (place) {
                return place;
            }
        }
        const place = await this._getPlaceByOsmRef(args);
        if (place instanceof Error) {
            return place;
        }
        this.places.set(place.id, place);
        return place;
    };

    getPlaceById = async (
        args: { id: number },
        options?: { useCache: boolean },
    ) => {
        if (options?.useCache) {
            const place = this.places.get(args.id);
            if (place) {
                return place;
            }
        }
        const place = await this._getPlaceById(args);
        if (place instanceof Error) {
            return place;
        }
        this.places.set(place.id, place);
        return place;
    };

    // New: getPlace (alias for /place/{id})
    getPlace = async (args: { id: number }) => {
        const res = await this._getPlace(args);
        return res;
    };

    // Location
    /**
     * @deprecated prefer to .resolver.getLocationByID
     * remove after: 2024/10/10
     */
    getLocation = async (id: number) => {
        return this.resolver.getLocationByID(id);
    };

    /**
     * @deprecated prefer to .getLocationCategories
     * | remove after: 2024/10/10
     */
    getLocationTags = () => {
        return getLocationTags(this.rest_api_url)();
    };

    getLocationCategories = async () => {
        const tags = await this.getLocationTags();
        if (tags instanceof Error) {
            return tags;
        }
        const categories = convertToLocationCategories(tags);
        return categories;
    };

    // Calendar Event
    /** The texts and tags linking an event's Nostr version to its page, found by its id or d tag. */
    private calendarEventLink(
        args: { title: string; description: string; summary: string },
        idOrDTag: number | string,
    ) {
        return withSatlantisLink(args, `${webAppOrigin(this.rest_api_url)}/events/${idOrDTag}`);
    }

    createCalendarEvent = async (args: {
        // When set, the event is created via POST /secure/calendar/{calendarId}/events,
        // which also adds it to the calendar and sets it as the event's official
        // calendar. Requires edit permission on the calendar.
        calendarId?: number;
        description: string;
        placeATag: string | undefined;
        calendarEventType: string;
        url: string;
        title: string;
        imageURL: string;
        // todo: use RFC3339 / ISO8601 format
        startDate: Date;
        endDate: Date;
        timezone: string;
        geoHash: string;
        location: string;
        locationClarification?: string;
        cohosts?: string;
        venue: string;
        calendarEventTags: string;
        placeId: number | undefined;
        summary: string;
        website: string;
        googleMapsUri: string;
        venueName: string;
        googlePlaceId: string;
        autoFollow?: CalendarEventAutoFollow;
        allowCohostsToDownloadAttendeeList?: boolean;
        enableWaitlist?: boolean;
        capacity?: number;
        isLimitedEvent?: boolean;
        gatedEvent?: boolean;
        isUnlisted?: boolean;
        isHidingAttendees?: boolean;
        isHidingLocation?: boolean;
        isOnline?: boolean;
        contactEmail?: string;
        multipleTicketsPurchaseAllowed?: boolean;
        currency?: string;
        isExternallyManaged?: boolean;
        externalWebsite?: string;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        // The event has no id until the api stores it, so its link uses the d tag, which the api and
        // web app also accept.
        const dTag = generateUUID();
        const link = args.isExternallyManaged ? undefined : this.calendarEventLink(args, dTag);
        const tags: Tag[] = [
            ["d", dTag],
            ["t", args.calendarEventType],
            ["r", args.url],
            ["title", args.title],
            ["image", args.imageURL],
            ["start", Math.floor(args.startDate.getTime() / 1000).toString()],
            ["end", Math.floor(args.endDate.getTime() / 1000).toString()],
            ["start_tzid", args.timezone],
            ["g", args.geoHash],
            ["summary", link?.summary ?? args.summary],
            ["url", args.url],
            ["calendar_event_tags", args.calendarEventTags ?? ""],
            ["autoFollow", args.autoFollow ?? "owner"],

            [
                "rsvp_gated_enabled",
                args.gatedEvent ? args.gatedEvent.toString() : "false",
            ],

            [
                "allowCohostsToDownloadAttendeeList",
                args.allowCohostsToDownloadAttendeeList
                    ? args.allowCohostsToDownloadAttendeeList.toString()
                    : "false",
            ],

            ["website", args.website],
            ["multiple_tickets_purchase_allowed", args.multipleTicketsPurchaseAllowed ? "true" : "false"],
        ];

        if (args.placeATag) {
            tags.push(["placeATag", args.placeATag]);
        }

        if (args.cohosts) {
            tags.push(["cohosts", args.cohosts]);
        }

        if (args.venue) {
            tags.push(["venue", args.venue]);
        }
        if (args.location) {
            tags.push(["location", args.location]);
        }

        if (args.locationClarification) {
            tags.push(["location_clarification", args.locationClarification]);
        }

        if (args.googleMapsUri) {
            tags.push(["googleMapsUri", args.googleMapsUri]);
        }

        if (args.venueName) {
            tags.push(["venue_name", args.venueName]);
        }

        if (args.googlePlaceId) {
            tags.push(["google_place_id", args.googlePlaceId]);
        }

        if (args.isLimitedEvent && args.capacity) {
            tags.push(["rsvp_limit", args.capacity.toString()]);
        }

        if (args.enableWaitlist && args.isLimitedEvent && args.capacity) {
            tags.push(["rsvp_waitlist_enabled", "true"]);
        } else {
            tags.push(["rsvp_waitlist_enabled", "false"]);
        }

        if (args.currency) {
            tags.push(["currency", args.currency]);
        }

        if (link) {
            tags.push(...link.tags);
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.Calendar_Time,
            content: link?.description ?? args.description,
            tags,
        });

        if (event instanceof Error) {
            return event;
        }

        const eventInput = {
            ...(args.placeId && { placeId: args.placeId }), // Only include if placeId exists
            ...(args.isUnlisted !== undefined && { isUnlisted: args.isUnlisted }),
            ...(args.contactEmail !== undefined && { contactEmail: args.contactEmail }),
            ...(args.isExternallyManaged !== undefined && { isExternallyManaged: args.isExternallyManaged }),
            ...(args.externalWebsite !== undefined && { externalWebsite: args.externalWebsite }),
            event,
            isHidingAttendees: args.isHidingAttendees ?? false,
            isHidingLocation: args.isHidingLocation ?? false,
            isOnline: args.isOnline ?? false,
        };
        const res = args.calendarId !== undefined
            ? await this.createEventInCalendar({ ...eventInput, calendarId: args.calendarId })
            : await this.postPlaceCalendarEvent(eventInput);
        if (res instanceof Error) {
            return res;
        }
        return { postResult: res, event };
    };

    updateCalendarEvent = async (args: {
        calendarEventId: number;
        description: string;
        /** The description is Markdown (web-app). Without it the api keeps a stored Markdown description and summary as they are. */
        markdown?: boolean;
        dTag?: string; // the event's current d tag; looked up from the event when missing
        placeATag: string | undefined;
        calendarEventType: string;
        url: string;
        title: string;
        imageURL: string;
        // todo: use RFC3339 / ISO8601 format
        startDate: Date;
        endDate: Date;
        timezone: string;
        geoHash: string;
        location: string;
        locationClarification?: string;
        placeId: number | undefined;
        summary: string;
        website: string;
        // todo: use RFC3339 / ISO8601 format
        cohosts?: string;
        venue: string;
        calendarEventTags: string;
        googleMapsUri: string;
        venueName: string;
        googlePlaceId: string;
        autoFollow?: CalendarEventAutoFollow;
        allowCohostsToDownloadAttendeeList?: boolean;
        enableWaitlist?: boolean;
        capacity?: number;
        isLimitedEvent?: boolean;
        gatedEvent?: boolean;
        isHidingAttendees?: boolean;
        isUnlisted?: boolean;
        isOnline?: boolean;
        contactEmail?: string;
        multipleTicketsPurchaseAllowed?: boolean;
        currency?: string;
        isExternallyManaged?: boolean;
        externalWebsite?: string;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        // Kind 31923 is addressable: relays and clients replace the previous version only when
        // the d tag stays the same, so an update must reuse the event's d tag. Callers that
        // don't pass it get the one stored on the event. Events that were never published to
        // Nostr (e.g. some imported ones) have none yet, so this first version gets a new one.
        let dTag = args.dTag;
        let isExternallyManaged = args.isExternallyManaged;
        if (!dTag || isExternallyManaged === undefined) {
            const existing = await this.getEventDetails({ eventId: args.calendarEventId.toString() });
            if (existing instanceof Error) {
                return existing;
            }
            dTag = dTag || existing.dtag || generateUUID();
            isExternallyManaged ??= existing.isExternallyManaged;
        }
        const link = isExternallyManaged ? undefined : this.calendarEventLink(args, args.calendarEventId);

        const tags: Tag[] = [
            ["d", dTag],
            ["t", args.calendarEventType],
            ["r", args.url],
            ["title", args.title],
            ["image", args.imageURL],
            ["start", Math.floor(args.startDate.getTime() / 1000).toString()],
            ["end", Math.floor(args.endDate.getTime() / 1000).toString()],
            ["start_tzid", args.timezone],
            ["g", args.geoHash],
            ["summary", link?.summary ?? args.summary],
            ["url", args.url],
            ["calendar_event_tags", args.calendarEventTags ?? ""],
            ["website", args.website],
            ["autoFollow", args.autoFollow ?? "owner"],
            [
                "rsvp_gated_enabled",
                args.gatedEvent ? args.gatedEvent.toString() : "false",
            ],

            [
                "allowCohostsToDownloadAttendeeList",
                args.allowCohostsToDownloadAttendeeList
                    ? args.allowCohostsToDownloadAttendeeList.toString()
                    : "false",
            ],
            ["multiple_tickets_purchase_allowed", args.multipleTicketsPurchaseAllowed ? "true" : "false"],
        ];

        if (args.placeATag) {
            tags.push(["placeATag", args.placeATag]);
        }

        if (args.cohosts) {
            tags.push(["cohosts", args.cohosts]);
        }

        if (args.venue) {
            tags.push(["venue", args.venue]);
        }
        if (args.location) {
            tags.push(["location", args.location]);
        }

        if (args.locationClarification) {
            tags.push(["location_clarification", args.locationClarification]);
        }

        if (args.googleMapsUri) {
            tags.push(["googleMapsUri", args.googleMapsUri]);
        }

        if (args.venueName) {
            tags.push(["venue_name", args.venueName]);
        }

        if (args.googlePlaceId) {
            tags.push(["google_place_id", args.googlePlaceId]);
        }

        if (args.isLimitedEvent && args.capacity) {
            tags.push(["rsvp_limit", args.capacity.toString()]);
        }

        if (args.enableWaitlist && args.isLimitedEvent && args.capacity) {
            tags.push(["rsvp_waitlist_enabled", "true"]);
        } else {
            tags.push(["rsvp_waitlist_enabled", "false"]);
        }

        if (args.currency) {
            tags.push(["currency", args.currency]);
        }

        if (link) {
            tags.push(...link.tags);
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.Calendar_Time,
            content: link?.description ?? args.description,
            tags,
        });

        if (event instanceof Error) {
            return event;
        }

        const res = await this.putUpdateCalendarEvent({
            calendarEventId: args.calendarEventId,
            ...(args.placeId && { placeId: args.placeId }), // Only include if placeId exists
            ...(args.contactEmail !== undefined && { contactEmail: args.contactEmail }),
            ...(args.isExternallyManaged !== undefined && { isExternallyManaged: args.isExternallyManaged }),
            ...(args.externalWebsite !== undefined && { externalWebsite: args.externalWebsite }),
            event,
            isHidingAttendees: args.isHidingAttendees,
            isUnlisted: args.isUnlisted,
            isOnline: args.isOnline ?? false,
        }, { markdown: args.markdown });
        if (res instanceof Error) {
            return res;
        }
        return { postResult: res, event };
    };

    updateCalendarEventListing = async (args: {
        eventId: number;
        isUnlisted: boolean;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        if (args.isUnlisted) {
            const res = await this.unlistCalendarEvent({
                eventId: args.eventId,
            });
            return res;
        } else {
            const res = await this.relistCalendarEvent({
                eventId: args.eventId,
            });
            return res;
        }
    };

    toggleCalendarEventAttendees = async (args: {
        eventId: number;
        isHidingAttendees: boolean;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        if (args.isHidingAttendees) {
            const res = await this.hideAttendeesCalendarEvent({
                eventId: args.eventId,
            });
            return res;
        } else {
            const res = await this.unhideAttendeesCalendarEvent({
                eventId: args.eventId,
            });
            return res;
        }
    };

    toggleCalendarEventLocationVisibility = async (args: {
        eventId: number;
        isHidingLocation: boolean;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        if (args.isHidingLocation) {
            const res = await this.hideLocationCalendarEvent({
                eventId: args.eventId,
            });
            return res;
        } else {
            const res = await this.unhideLocationCalendarEvent({
                eventId: args.eventId,
            });
            return res;
        }
    };

    createCalendarEventNote = async (args: {
        calendarEventId: number;
        /** The event's own Nostr calendar event; its address goes in the note's `a` tag. */
        calendarEvent: CalendarEventAddressFields;
        content: string;
        /** Also publish the comment to Nostr (off by default). */
        toNostr?: boolean;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content: args.content,
            tags: calendarEventAddressTags(args.calendarEvent),
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this.postCalendarEventNote({
            calendarEventId: args.calendarEventId,
            event,
            toNostr: args.toNostr ?? false,
        });
        if (res instanceof Error) {
            return res;
        }
        return { postResult: res, event };
    };

    /**
     * Signs a kind 7 reaction with the emoji and sets it as the caller's reaction on a comment,
     * announcement or reply in an event's discussion (the same emoji again removes it).
     */
    reactToEventDiscussionNote = async (args: {
        eventId: number;
        note: { id: number; nostrId: string; pubkey: string; kind: number };
        emoji: string;
    }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.REACTION,
            content: args.emoji,
            tags: [
                ["e", args.note.nostrId],
                ["p", args.note.pubkey],
                ["k", String(args.note.kind)],
            ],
        });
        if (event instanceof Error) {
            return event;
        }
        return this.postEventDiscussionReaction({ eventId: args.eventId, noteId: args.note.id, event });
    };

    createCalendarEventAnnouncementV2 = async (args: {
        /** The event; its own Nostr address goes in the note's `a` tag. */
        event: { id: number } & CalendarEventAddressFields;
        subject: string;
        body: string;
        toEmail: boolean;
        toNostr: boolean;
        toDiscussion: boolean;
        toNotification: boolean;
        recipients: { id: number }[];
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content: args.body,
            tags: calendarEventAddressTags(args.event),
        });
        if (event instanceof Error) {
            return event;
        }
        const res = await this.postCalendarEventAnnouncementV2({
            calendarEventId: args.event.id,
            event,
            toEmail: args.toEmail,
            toNostr: args.toNostr,
            toDiscussion: args.toDiscussion,
            toNotification: args.toNotification,
            emailSubject: args.subject,
            emailRecipientIds: args.recipients.map((r) => r.id),
        });
        if (res instanceof Error) {
            return res;
        }
        return { postResult: res, event };
    };

    updateAnnouncementContent = async (args: {
        /** The event; its own Nostr address goes in the note's `a` tag. */
        event: { id: number } & CalendarEventAddressFields;
        announcementId: number;
        content: string;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content: args.content,
            tags: calendarEventAddressTags(args.event),
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this.putAnnouncementContent({
            calendarEventId: args.event.id,
            announcementId: args.announcementId,
            event,
        });
        if (res instanceof Error) {
            return res;
        }
        return { putResult: res, event };
    };

    /**
     * Edits the caller's own comment or reply in an event's discussion: signs the new text as a
     * kind 1 note with the note's original tags (so it stays tied to the same event and thread)
     * and replaces the note's text. Announcements are edited with `updateAnnouncementContent`.
     */
    editEventDiscussionNote = async (args: {
        eventId: number;
        note: { id: number; tags?: string | null };
        content: string;
    }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content: args.content,
            tags: parseNoteTags(args.note.tags),
        });
        if (event instanceof Error) {
            return event;
        }
        return this.putEventDiscussionNote({ eventId: args.eventId, noteId: args.note.id, event });
    };

    /**
     * Makes an accepted admin co-host the event's owner. On Nostr the event belongs to the key that
     * signed it, so its owner also signs the cancellation of their copy there, and the new owner
     * publishes their own: the api does when it keeps their key, else see publishCalendarEventAsOwner.
     */
    transferCalendarEventOwnership = async (args: {
        event: { id: number; nostrId: string } & CalendarEventAddressFields;
        /** Account of the new owner. */
        accountId: number;
        /** Whether the caller is the event's owner; a platform admin can't sign for them. */
        isOwner: boolean;
    }) => {
        let cancellation: NostrEvent | undefined;
        if (args.isOwner) {
            const signer = await this.getNostrSigner();
            if (signer instanceof Error) {
                return signer;
            }
            // Otherwise the copy on Nostr isn't theirs: they never published theirs after an earlier transfer.
            if (args.event.nostrId && signer.publicKey.hex === args.event.pubkey) {
                const event = await prepareNostrEvent(signer, {
                    kind: NostrKind.DELETE,
                    tags: [["e", args.event.nostrId], ...calendarEventAddressTags(args.event)],
                    content: "",
                });
                if (event instanceof Error) {
                    return event;
                }
                cancellation = event;
            }
        }
        return this.putCalendarEventOwner({
            eventId: args.event.id,
            accountId: args.accountId,
            event: cancellation,
        });
    };

    /**
     * Signs and publishes the event to Nostr as its owner. Needed after a transfer to an owner who
     * signs with their own key: until then the event's `pubkey` is the previous owner's.
     */
    publishCalendarEventAsOwner = async (args: { eventId: number }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const draft = await this.getCalendarEventNostrDraft(args);
        if (draft instanceof Error) {
            return draft;
        }
        const event = await prepareNostrEvent(signer, {
            kind: draft.kind as NostrKind,
            content: draft.content,
            tags: draft.tags as Tag[],
        });
        if (event instanceof Error) {
            return event;
        }
        return this.putCalendarEventNostrVersion({ eventId: args.eventId, event });
    };

    deleteCalendarEvent = async (args: {
        eventId: string;
        placeCalendarEventId: number;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.DELETE,
            tags: [["e", args.eventId]],
            content: "",
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this.deletePlaceCalendarEvent({
            placeCalendarEventId: args.placeCalendarEventId,
            event,
        });
        if (res instanceof Error) {
            return res;
        }
        return { postResult: res, event };
    };

    deleteCalendarEventById = async (args: {
        eventId: string;
        placeCalendarEventId: number;
    }) => {
        const jwtToken = this.getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.DELETE,
            tags: [["e", args.eventId]],
            content: "",
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this.deletePlaceCalendarEventById({
            placeCalendarEventId: args.placeCalendarEventId,
            event,
        });
        if (res instanceof Error) {
            return res;
        }
        return { postResult: res, event };
    };

    // TODO: Depricated method
    async getInterestsOf(pubkey: PublicKey) {
        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }
        const res = await getInterestsOf(relay, pubkey);
        await relay.close();
        return res;
    }

    // TODO: Depricated method
    async publishInterest(interests: Iterable<string>) {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const interest_tags: Tag[] = [];
        for (const interest of interests) {
            interest_tags.push(["t", interest]);
        }
        const event = await prepareNostrEvent(signer, {
            kind: 10015 as NostrKind, // TODO: add to blowater: NostrKind.Interests
            content: "",
            tags: interest_tags,
        });
        if (event instanceof Error) {
            return event;
        }
        const relay = SingleRelayConnection.New(this.relay_url, { log: false });
        if (relay instanceof Error) {
            return relay;
        }
        const res = await relay.sendEvent(event);
        await relay.close();
        if (res instanceof Error) {
            return res;
        }
        return event;
    }

    async updateInterests(interests: Interest[]) {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        return createInterests(this.rest_api_url, this.getJwt)(interests);
    }

    /**
     * Checks the availability of a NIP05 address on a given domain.
     */
    checkUsernameAvailability = async (userName: string) => {
        const domain = webAppOrigin(this.rest_api_url);
        const response = await getPubkeyByNip05({ domain, name: userName });
        if (response instanceof Error) {
            return response;
        }
        if (response == undefined) {
            return true;
        }
        return false;
    };

    /**
     * Prepare a kind0 (metadata) Nostr event.
     * Public wrapper around the private prepareKind0 helper.
     */
    prepareKind0 = async (signer: Signer, metadata: Kind0MetaData) => {
        return await prepareKind0(signer, metadata);
    };

    /**
     * Directly update an account via the REST API.
     * Useful for setting username/displayName after login without going through updateMyProfile.
     */
    updateAccountDirect = async (args: Parameters<ReturnType<typeof updateAccount>>[0]) => {
        return await this.updateAccount(args);
    };

    /**
     * get following list of the current pubkey
     * @unstable
     */
    getMyFollowingPubkeys = async () => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }
        const following = await getFollowingPubkeys(signer.publicKey, relay);
        await relay.close();
        return following;
    };

    /**
     * get following list of the given pubkey
     * @unstable
     */
    getAccountFollowingPubkeys = async (pubkey: string | PublicKey) => {
        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }

        try {
            const publicKey = pubkey instanceof PublicKey ? pubkey : PublicKey.FromString(pubkey);

            if (publicKey instanceof Error) {
                return publicKey;
            }

            return await getFollowingPubkeys(publicKey, relay);
        } finally {
            await relay.close();
        }
    };

    /**
     * get note by nostrId
     * @unstable
     */
    getOriginalNoteByNostrId = async (noteId: string) => {
        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }

        try {
            return await relay.getEvent(noteId);
        } finally {
            await relay.close();
        }
    };

    /**
     * Follow and unfollow in one contact list publish. Resolves to `true` once the server
     * accepted the new list (or nothing needed to change), otherwise to an `Error`.
     */
    updateFollowings = async (changes: FollowingChanges) => {
        return updateFollowings(
            this,
            changes,
            (author) => getContactListsFromRelays(author, [this.relay_url]),
        );
    };

    followPubkeys = async (toFollow: PublicKey[]) => {
        return followPubkeys(this.relay_url, toFollow, this);
    };

    unfollowPubkeys = async (toUnfollow: PublicKey[]) => {
        return unfollowPubkeys(this.relay_url, toUnfollow, this);
    };

    unfollowPubkey = async (pubkeyToUnfollow: PublicKey) => {
        return this.unfollowPubkeys([pubkeyToUnfollow]);
    };

    submitAmbassadorApplication = async (args: {
        place: string;
        comment: string;
        email?: string;
        whatsapp?: string;
        telegram?: string;
        nostr_only: boolean;
        satlantis_pubkey: PublicKey;
        countryCode: string;
    }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        let content = "#Ambassador Application\n" +
            `Place: ${args.place}\n\n` +
            args.comment +
            "\n\n";
        if (args.nostr_only) {
            content += "Contact: Nostr Only\n";
        } else if (!args.email && !args.telegram && !args.whatsapp) {
            return new Error("need at least 1 contact method");
        } else {
            if (args.email) {
                content += `Email: ${args.email}\n`;
            }
            if (args.telegram) {
                content += `Telegram: ${args.telegram}\n`;
            }
            if (args.whatsapp) {
                content += `WhatsApp: ${args.whatsapp}\n`;
            }
        }

        const signedEvent = await prepareEncryptedNostrEvent(signer, {
            content,
            kind: NostrKind.DIRECT_MESSAGE,
            algorithm: "nip4",
            tags: [["p", args.satlantis_pubkey.hex]],
            encryptKey: args.satlantis_pubkey,
        });
        if (signedEvent instanceof Error) {
            return signedEvent;
        }

        const err2 = await this.postAmbassadorInquiry({
            countryCode: args.countryCode,
            kind4: signedEvent,
            placeName: args.place,
        });
        if (err2 instanceof Error) {
            return err2;
        }

        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }
        const err = await relay.sendEvent(signedEvent);
        await relay.close();
        if (err instanceof Error) {
            return err;
        }
        return signedEvent;
    };

    uploadFile = async (args: { file: File; directory?: string }) => {
        const res = await this.presign({
            filename: args.file.name,
            directory: args.directory,
            content_type: args.file.type,
        });
        if (res instanceof Error) {
            return res;
        }

        const response = await safeFetch(res.url, {
            method: "PUT",
            body: args.file,
            headers: {
                "Content-Type": args.file.type,
            },
        });
        if (response instanceof Error) {
            return response;
        }
        const body = await response.text();
        if (body instanceof Error) {
            return body;
        }
        // S3 answers a rejected PUT (e.g. a Content-Type that doesn't match the signed one) with a
        // non-2xx status and no object; returning the URL would point callers at a missing file.
        if (response.status < 200 || response.status >= 300) {
            return new ApiError(response.status, body);
        }
        const url = newURL(res.url);
        if (url instanceof Error) {
            return url;
        }
        return new URL(url.pathname, this.aws_cdn_url);
    };

    blacklistAccount = async (args: { pubkey: PublicKey }) => {
        const response = await this._blackListAccount({
            npub: args.pubkey.bech32(),
        });
        if (response instanceof Error) {
            return response;
        }

        return response;
    };

    /**
     * @param id
     *      PublicKey: get the user profile by Nostr Public Key
     *
     * @deprecated prefer to .resolver.getUser
     *  all resolver APIs will be moved to .resolve in the future
     * remove after: 2024/10/17
     */
    getUserProfile = async (
        pubkey: PublicKey | string,
    ): Promise<UserResolver | Error> => {
        return this.resolver.getUser(pubkey);
    };

    /**
     * Drops every identity-scoped cache held on the client.
     *
     * `me`, `users` and `accounts` are keyed by pubkey/npub but `me` is not —
     * it is whichever account resolved last. On a multi-account device the
     * client instance outlives the signed-in account, so without this the
     * previous account's `UserResolver` stays reachable through
     * `getMyProfile({ useCache: true })` and its `Account` through
     * `getAccount(..., { useCache: true })` after a switch. Call it whenever
     * the active signer changes.
     */
    clearIdentityCaches = () => {
        this.me = undefined;
        this.users.clear();
        this.accounts.clear();
    };

    getMyProfile = async (options?: {
        useCache: boolean;
    }): Promise<UserResolver | Error> => {
        if (options?.useCache && this.me) {
            return this.me;
        }
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const me = await this.resolver.getUser(signer.publicKey, options);
        if (me instanceof Error) {
            return me;
        }

        this.me = me;
        return me;
    };

    /**
     * @param options.onStage tells the caller which step the save is on, so a UI can say what it waits for:
     * "checking" (reading the stored account and the newest kind 0 from the relays), "signing" (waiting on
     * the signer) and "saving" (sending the signed event to the api).
     */
    updateMyProfile = async (
        metaData: Kind0MetaData,
        options?: { onStage?: (stage: "checking" | "signing" | "saving") => void },
    ) => {
        // Reported before the first await, so a UI gets it synchronously from this call.
        options?.onStage?.("checking");
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        if (this.me == undefined) {
            const currentProfile = await this.resolver.getUser(signer.publicKey);
            if (currentProfile instanceof Error) {
                return currentProfile;
            }
            this.me = currentProfile;
        }

        // Build NIP-24 compliant kind0 for Nostr relays:
        // NIP-24: `name` = handle/username, `display_name` = display name
        // Backend: `name` = display name, `displayName` = display name, `username` = handle
        const handle = metaData.username || metaData.name || "";
        const displayName = metaData.displayName || metaData.display_name || "";

        // The stored account is what the edit started from: a field equal to it wasn't changed.
        const stored = await this.getAccount({ npub: signer.publicKey.bech32() });
        if (stored instanceof Error) {
            return stored;
        }
        const storedFields = stored as unknown as Record<string, unknown>;
        const changed: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(metaData)) {
            if (KIND0_NAME_KEYS.has(key) || value === undefined || value === null) continue;
            if (!sameProfileValue(value, storedFields[key])) changed[key] = value;
        }
        if (!sameProfileValue(handle, stored.username || stored.name)) {
            Object.assign(changed, { name: handle, username: handle });
        }
        if (!sameProfileValue(displayName, stored.displayName)) {
            Object.assign(changed, { display_name: displayName, displayName });
        }

        // Kind 0 is replaceable, so whatever the user didn't change is kept from their newest kind 0
        // (other clients' values, fields Satlantis doesn't edit, NIP-39 `i` tags). Satlantis' own
        // values only fill what the relays don't have, or everything when no relay answers.
        const latest = await this.getLatestKind0(signer.publicKey);
        const latestContent = latest ? parseKind0Content(latest.content) : {};
        const newNip05 = nip05ForNewUsername(metaData, stored, latestContent);
        if (newNip05) {
            metaData = { ...metaData, nip05: newNip05 };
            changed.nip05 = newNip05;
        }
        const kind0MetaData = {
            ...withoutEmptyValues({ ...metaData, name: handle, display_name: displayName }),
            ...latestContent,
            ...changed,
        };
        options?.onStage?.("signing");
        const kind0 = await prepareKind0(signer, kind0MetaData, latest?.tags ?? []);
        if (kind0 instanceof Error) {
            return kind0;
        }

        // Send REST body with original field semantics (backend expects `name` = display name)
        this.me.metaData = metaData;
        options?.onStage?.("saving");
        {
            // The api clears picture and about when they arrive empty, so they go only when the user
            // changed them: a stale or partial profile in the caller must not wipe the stored values.
            const body: Record<string, unknown> = { ...metaData };
            for (const key of CLEARABLE_PROFILE_KEYS) {
                if (!(key in changed)) delete body[key];
            }
            const res = await this.updateAccount({
                npub: signer.publicKey.bech32(),
                data: {
                    ...(body as Kind0MetaData),
                    event: kind0,
                },
            });
            if (res instanceof Error) {
                return res;
            }
        }

        // The api publishes the stored kind 0 to its relays.
        return this.me;
    };

    updateMyInterests = async (interests: string[]) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.Interests,
            tags: interests.map((i) => ["t", i]),
            content: "",
        });
        if (event instanceof Error) {
            return event;
        }

        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }
        const err = await relay.sendEvent(event);
        await relay.close();
        if (err instanceof Error) {
            return err;
        }
        if (this.me) {
            this.me.interests = interests;
        }
    };

    /**
     * get notes that are created by this pubkey
     *
     * @param args.page.after
     *      get notes after this time
     *      or from the beginning
     *
     * @unstbale
     */
    getNotesOf = async (args: {
        pubkey: PublicKey;
        page: {
            since?: Date;
            until?: Date;
            offset: number;
            limit: number;
        };
    }) => {
        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) return relay;

        const until = Math.floor(
            (Number(args.page.until || 0) || Date.now()) / 1000,
        );
        const since = Math.floor(Number(args.page.since || 0) / 1000) || undefined;

        const sub = await relay.newSub("getNotesOf", {
            kinds: [NostrKind.TEXT_NOTE],
            authors: [args.pubkey.hex],
            limit: args.page.limit,
            since,
            until,
        });
        if (sub instanceof Error) {
            await relay.close();
            return sub;
        }

        async function* get(
            chan: AsyncIterable<RelayResponse_REQ_Message>,
            relay: SingleRelayConnection,
        ) {
            for await (const msg of chan) {
                if (msg.type == "EOSE") {
                    await relay.close();
                    return;
                } else if (msg.type == "EVENT") {
                    yield msg.event;
                } else {
                    console.info(msg);
                }
            }
        }
        return get(sub.chan, relay);
    };

    /**
     * For note that contain multiple images, the image upload process can be completed in advance
     * @param args.content example: `${text}\n${imageUrl1}\n${imageUrl2}`
     *
     * @unstable
     */
    postPlaceMediaNote = async (args: {
        content: string;
        images: string[];
        placeID: number;
    }) => {
        const { content, placeID: placeId } = args;
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const tags: Tag[] = [];
        for (const image of args.images) {
            tags.push(["image", image]);
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content,
            tags,
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this._postNote({
            event,
            noteType: NoteType.MEDIA,
            placeId,
        });
        return res;
    };

    /**
     * @param args.content example: `${text}`
     *
     * @unstable
     */
    postPlaceBasicNote = async (args: { content: string; placeID: number }) => {
        const { content, placeID: placeId } = args;
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content,
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this._postNote({
            event,
            noteType: NoteType.BASIC,
            placeId,
        });
        return res;
    };

    /**
     * @param args.placeEvent required if posting under a place/city
     *
     * @unstable
     */
    postNote = async (args: {
        content: string;
        image?: File | File[];
        iTag?: any[];
        eTag?: any[];
        pTag?: any[];
        qTag?: any[];
        placeID?: number;
        isRepost?: boolean;
        hasVideo?: boolean;
        thumbnail?: File;
    }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }
        let fullContent = `${args.content}`;

        const uploadedImageUrls: string[] = [];
        if (Array.isArray(args.image)) {
            for (const file of args.image) {
                const uploadedImageUrl = await this.uploadFile({ file });
                if (uploadedImageUrl instanceof Error) {
                    return uploadedImageUrl;
                }
                uploadedImageUrls.push(uploadedImageUrl.toString());
            }
        } else if (args.image) {
            const uploadedImageUrl = await this.uploadFile({ file: args.image });
            if (uploadedImageUrl instanceof Error) {
                return uploadedImageUrl;
            }
            uploadedImageUrls.push(uploadedImageUrl.toString());
        }

        if (uploadedImageUrls.length > 0) {
            const imageUrlsString = uploadedImageUrls.join("\n");
            fullContent = `${args.content}\n${imageUrlsString}`;
        }

        const nostrProps: any = {
            kind: args.isRepost ? 6 : NostrKind.TEXT_NOTE,
            content: fullContent,
            tags: [],
        };
        if (args.iTag) {
            nostrProps.tags.push(args.iTag);
        }
        if (args.eTag) {
            nostrProps.tags.push(args.eTag);
        }
        if (args.pTag) {
            nostrProps.tags.push(args.pTag);
        }
        if (args.qTag) {
            nostrProps.tags.push(args.qTag);
        }

        // This image tag is used to display a thumbnail when notifying
        if (args.hasVideo) {
            if (args.thumbnail) {
                const uploadedThumbnailUrl = await this.uploadFile({
                    file: args.thumbnail,
                });
                if (uploadedThumbnailUrl instanceof Error) {
                    return uploadedThumbnailUrl;
                }
                nostrProps.tags.push(["image", uploadedThumbnailUrl.toString()]);
            }
        } else {
            for (const image of uploadedImageUrls) {
                nostrProps.tags.push(["image", image]);
            }
        }

        const event = await prepareNostrEvent(signer, nostrProps);
        if (event instanceof Error) {
            return event;
        }

        const res = await this._postNote({
            event,
            noteType: args.image || args.hasVideo
                ? NoteType.MEDIA
                : args.qTag
                ? NoteType.BASIC
                : NoteType.BASIC,
            placeId: args.placeID,
        });
        return res;
    };

    /**
     * reply/comment to an event
     *
     * @unstable
     */
    replyTo = async (args: { event: NostrEvent; content: string }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        // https://github.com/nostr-protocol/nips/blob/master/10.md#marked-e-tags-preferred
        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content: args.content,
            tags: [["e", args.event.id, this.relay_url, "reply"]],
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this._postNote({
            event,
            noteType: NoteType.BASIC,
        });
        if (res instanceof Error) {
            return res;
        }
    };

    /**
     * only business users/accounts can do it
     *
     * @unstable
     */
    postBusinessGalleryImage = async (args: { image: File }) => {
        const signer = await this.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const me = await this.getMyProfile();
        if (me instanceof Error) {
            return me;
        }
        const isBusiness = await me.getIsBusiness();
        if (isBusiness instanceof Error) {
            return isBusiness;
        }
        if (isBusiness != true) {
            return new Error("you are not a business user");
        }

        const uploadedImageUrl = await this.uploadFile({ file: args.image });
        if (uploadedImageUrl instanceof Error) {
            return uploadedImageUrl;
        }

        const fullContent = `${uploadedImageUrl}`;

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.TEXT_NOTE,
            content: fullContent,
        });
        if (event instanceof Error) {
            return event;
        }

        const res = await this._postNote({
            event,
            noteType: NoteType.GALLERY,
        });
        return res;
    };

    /**
     * https://github.com/nostr-protocol/nips/blob/master/25.md#reactions
     *
     * @unstable The return type might change
     */
    getLikesOfNote = async (args: { nostrID: string | NoteID }) => {
        if (typeof args.nostrID == "string") {
            args.nostrID = NoteID.FromString(args.nostrID);
        }
        const relay = SingleRelayConnection.New(this.relay_url);
        if (relay instanceof Error) {
            return relay;
        }

        const stream = await relay.newSub("getLikesOfNote", {
            "#e": [args.nostrID.hex],
            kinds: [NostrKind.REACTION],
        });
        if (stream instanceof Error) {
            await relay.close();
            return stream;
        }
        type x = typeof stream;
        async function* data(s: x) {
            for await (const msg of s.chan) {
                if (msg.type == "EOSE") {
                    return;
                } else if (msg.type == "NOTICE") {
                    console.debug(s.filters, msg.note);
                    continue;
                }
                yield msg.event;
            }
        }
        return data(stream);
    };

    getAccountByUsername = async (args: { username: string }) => {
        const account = await this._getAccount(args);
        if (account instanceof Error) {
            return account;
        }
        return account;
    };

    getAccount = async (
        args: { npub: string },
        options?: { useCache: boolean },
    ) => {
        if (options?.useCache) {
            const account = this.accounts.get(args.npub);
            if (account) {
                return account;
            }
        }
        const account = await this._getAccount(args);
        if (account instanceof Error) {
            return account;
        }
        this.accounts.set(args.npub, account);
        return account;
    };

    getAccountFollowers = async (args: {
        npub: string;
        page: number;
        limit: number;
    }) => {
        const response = await this._getAccountFollowers(args);
        if (response instanceof Error) {
            return response;
        }
        return response;
    };

    getAccountFollowings = async (args: {
        npub: string;
        page: number;
        limit: number;
        includeLightning?: boolean;
        onlyWithLightning?: boolean;
    }) => {
        const response = await this._getAccountFollowings(args);
        if (response instanceof Error) {
            return response;
        }
        return response;
    };

    fetchMetadataEventsFromRelay = async (args: {
        relayUrl: string;
        limit: number;
        since: Date;
        pubkey: PublicKey;
        timeoutMs?: number;
    }): Promise<RelayKind0Metadata[] | Error> => {
        const metadataEvents: RelayKind0Metadata[] = [];

        // Establish a connection to the relay
        const relay = SingleRelayConnection.New(args.relayUrl, { log: false });
        if (relay instanceof Error) {
            return relay;
        }

        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        try {
            const fetchEvents = async (): Promise<Error | undefined> => {
                // newSub also waits for a connecting WebSocket. Keep it inside the
                // timeout so one stalled relay can never block the whole login.
                const stream = await relay.newSub("fetchMetadata", {
                    authors: [args.pubkey.hex],
                    kinds: [0],
                    limit: args.limit,
                    since: Math.floor(args.since.valueOf() / 1000),
                });

                if (stream instanceof Error) {
                    return stream;
                }

                // Process every returned event. Relays do not guarantee that the
                // first event in a subscription is the latest replaceable event.
                for await (const msg of stream.chan) {
                    if (msg.type === "EOSE") {
                        break;
                    } else if (msg.type === "EVENT") {
                        const event = msg.event;
                        if (
                            event.kind !== NostrKind.META_DATA ||
                            event.pubkey !== args.pubkey.hex ||
                            !(await verifyEvent(event))
                        ) {
                            continue;
                        }

                        try {
                            const raw = JSON.parse(event.content) as Record<string, unknown>;
                            const metadata = normalizeKind0MetaData(raw);
                            metadataEvents.push({
                                relayUrl: args.relayUrl,
                                event: event as NostrEvent<NostrKind.META_DATA>,
                                metadata,
                            });
                        } catch (error) {
                            console.warn(`Invalid kind 0 metadata from ${args.relayUrl}`, error);
                        }
                    } else if (msg.type === "NOTICE") {
                        console.warn(msg.note);
                    }
                }
                return undefined;
            };

            if (args.timeoutMs && args.timeoutMs > 0) {
                const timeoutPromise = new Promise<"timeout">((resolve) => {
                    timeoutId = setTimeout(() => resolve("timeout"), args.timeoutMs);
                });
                const fetchResult = await Promise.race([fetchEvents(), timeoutPromise]);
                if (fetchResult instanceof Error) {
                    return fetchResult;
                }
            } else {
                const fetchResult = await fetchEvents();
                if (fetchResult instanceof Error) {
                    return fetchResult;
                }
            }
        } catch (error) {
            return error instanceof Error
                ? error
                : new Error(`Could not read metadata from ${args.relayUrl}`);
        } finally {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
            try {
                // Force close avoids waiting for a relay that is itself stuck while
                // login continues with metadata from the other relays.
                await relay.close(true);
            } catch {
                // Metadata relays are best-effort and must never block login.
            }
        }

        return metadataEvents;
    };

    /** Newest verified kind 0 of `pubkey` on the Satlantis relay and PROFILE_SOURCE_RELAYS, if any answers. */
    private getLatestKind0 = async (pubkey: PublicKey) => {
        const results = await Promise.allSettled(
            [this.relay_url, ...PROFILE_SOURCE_RELAYS].map((relayUrl) =>
                this.fetchMetadataEventsFromRelay({
                    relayUrl,
                    limit: 5,
                    since: new Date(0),
                    pubkey,
                    timeoutMs: PROFILE_SOURCE_TIMEOUT_MS,
                })
            ),
        );
        let latest: NostrEvent<NostrKind.META_DATA> | undefined;
        for (const result of results) {
            if (result.status !== "fulfilled" || result.value instanceof Error) continue;
            for (const { event } of result.value) {
                if (!latest || event.created_at > latest.created_at) latest = event;
            }
        }
        return latest;
    };

    fetchMetadataFromRelay = async (args: {
        relayUrl: string;
        limit: number;
        since: Date;
        pubkey: PublicKey;
    }): Promise<Kind0MetaData[] | Error> => {
        const result = await this.fetchMetadataEventsFromRelay(args);
        if (result instanceof Error) {
            return result;
        }
        return result.map(({ metadata }) => metadata);
    };

    postLocationGalleryImage = async (args: {
        image: File | URL;
        locationID: number;
        category: ImageCategory;
        accountId: number;
        highlight: boolean;
    }) => {
        let imageUrl: string;

        if (args.image instanceof URL) {
            imageUrl = args.image.toString();
        } else {
            const uploadedImageUrl = await this.uploadFile({
                file: args.image,
                directory: "location_photos",
            });
            if (uploadedImageUrl instanceof Error) {
                return uploadedImageUrl;
            }
            imageUrl = uploadedImageUrl.toString();
        }

        const res = await this._postLocationGalleryImage({
            locationID: args.locationID,
            url: imageUrl,
            source: `user_${args.accountId}`,
            category: args.category,
            highlight: args.highlight,
        });
        if (res instanceof Error) {
            return res;
        }
        return res;
    };

    /**
     * Resolver APIs that provides callers a cleaner relationships among all data types
     * @unstable
     * @returns Resolver
     */
    resolver = {
        getUser: async (
            pubkey: PublicKey | string,
            options?: {
                useCache: boolean;
            },
        ): Promise<UserResolver | Error> => {
            if (typeof pubkey == "string") {
                const _pubkey = PublicKey.FromString(pubkey);
                if (_pubkey instanceof Error) {
                    return _pubkey;
                }
                pubkey = _pubkey;
            }

            if (options?.useCache) {
                const user = this.users.get(pubkey.hex);
                if (user) {
                    return user;
                }
            }

            const account = await this.getAccount(
                {
                    npub: pubkey.bech32(),
                },
                options,
            );
            if (account instanceof Error) {
                return account;
            }

            const user = new UserResolver(
                this,
                pubkey,
                account.isAdmin || false,
                account.isBusiness,
                account.nip05,
                {
                    about: account.about,
                    banner: account.banner,
                    displayName: account.displayName,
                    lud06: account.lud06,
                    lud16: account.lud16,
                    name: account.name,
                    picture: account.picture,
                    website: account.website,
                },
            );
            this.users.set(user.pubkey.hex, user);
            return user;
        },

        getUserByUsername: async (
            username: string,
        ): Promise<UserResolver | Error> => {
            const account = await this.getAccountByUsername({ username });
            if (account instanceof Error) {
                return account;
            }
            const pubkey = PublicKey.FromString(account.pubKey);
            if (pubkey instanceof Error) {
                return pubkey;
            }
            return new UserResolver(
                this,
                pubkey,
                account.isAdmin || false,
                account.isBusiness,
                account.nip05,
                account,
            );
        },

        getFollowers: async (args: {
            npub: string;
            page: number;
            limit: number;
        }): Promise<UserResolver[] | Error> => {
            const followers = [];
            const _followers = await this._getAccountFollowers(args);
            if (_followers instanceof Error) {
                return _followers;
            }

            for (const f of _followers) {
                const _pubkey = PublicKey.FromString(f.pubKey);
                if (_pubkey instanceof Error) {
                    console.error(`Invalid pubkey: ${f.pubKey}`);
                    continue;
                }
                followers.push(
                    new UserResolver(this, _pubkey, f.isAdmin, f.isBusiness, f.nip05, f),
                );
            }
            return followers;
        },

        getFollowings: async (args: {
            npub: string;
            page: number;
            limit: number;
        }): Promise<UserResolver[] | Error> => {
            const followings = [];
            const response = await this._getAccountFollowings(args);
            if (response instanceof Error) {
                return response;
            }
            for (const f of response) {
                const _pubkey = PublicKey.FromString(f.pubKey);
                if (_pubkey instanceof Error) {
                    console.error(`Invalid pubkey: ${f.pubKey}`);
                    continue;
                }
                followings.push(
                    new UserResolver(this, _pubkey, f.isAdmin, f.isBusiness, f.nip05, f),
                );
            }
            return followings;
        },

        /**
         * @unstable
         */
        getGlobalFeed: async (args: {
            page: number;
            limit: number;
            placeId?: string;
            secure?: boolean;
        }) => {
            const me = await this.getNostrSigner();
            if (me instanceof Error) {
                return me;
            }
            const notes = await this.getNotes({
                page: args.page,
                limit: args.limit,
                placeId: args.placeId,
                secure: args.secure,
            });
            if (notes instanceof Error) {
                return notes;
            }
            const noteResolvers = [];
            for (const note of notes) {
                const r = new NoteResolver(this, {
                    type: "backend",
                    data: note,
                });
                noteResolvers.push(r);
            }
            return noteResolvers;
        },
        /**
         * NOTE: This return result is not a NoteResolver, so it should not be written here.
         */
        getGlobalFeedsOfLoginUser: async (args: {
            page: number;
            limit: number;
            accountId?: number;
            shouldBuildFeed?: boolean;
            lastNoteId?: number;
            shouldWait?: boolean;
        }) => {
            const me = await this.getNostrSigner();
            if (me instanceof Error) {
                return me;
            }
            if (args.shouldBuildFeed) {
                if (args.shouldWait) {
                    await this.buildGlobalFeed({
                        accountId: args.accountId,
                        secure: true,
                        lastNoteId: args.lastNoteId,
                    });
                } else {
                    this.buildGlobalFeed({
                        accountId: args.accountId,
                        secure: true,
                        lastNoteId: args.lastNoteId,
                    });
                }
            }
            const notes = await this.getNotes({
                page: args.page,
                limit: args.limit,
                accountId: args.accountId,
                secure: true,
            });
            if (notes instanceof Error) {
                return notes;
            }
            return notes;
        },
        getLocationByID: async (id: number) => {
            const data = await this.getLocationByID({ id });
            if (data instanceof Error) {
                return data;
            }
            return new LocationResolver(this, data);
        },
        getLocationByGoogleId: async (googleId: string) => {
            const data = await this.getLocationByGoogleId({ googleId });
            if (data instanceof Error) {
                return data;
            }
            return new LocationResolver(this, data);
        },
        /**
         * @unstable
         */
        getOwnerForLocation: async (args: { locationId: number }) => {
            const account = await this.getLocationOwner({
                locationId: args.locationId,
            });
            if (account instanceof Error || account === undefined) {
                return account;
            }
            const pubkey = PublicKey.FromHex(account.pubKey);
            if (pubkey instanceof Error) {
                return pubkey;
            }
            return new UserResolver(
                this,
                pubkey,
                account.isAdmin,
                account.isBusiness,
                account.nip05,
                account,
            );
        },
        /**
         * @unstable
         */
        getNotesOfPubkey: async (args: {
            page: number;
            limit: number;
            npub: string;
        }) => {
            const notes = await this.getNotesOfPubkey(args);
            if (notes instanceof Error) {
                return notes;
            }
            const noteResolvers = [];
            for (const note of notes) {
                const r = new NoteResolver(this, {
                    type: "backend",
                    data: note,
                });
                noteResolvers.push(r);
            }
            return noteResolvers;
        },
        /**
         * @unstable
         */
        getNote: async (args: { noteID: number; accountID?: number }) => {
            const note = await this.getNote(args);
            if (note instanceof Error) {
                return note;
            }
            return new NoteResolver(this, {
                type: "backend",
                data: note,
            });
        },
        /**
         * @unstable
         */
        getNoteCommentsById: async (args: {
            accountID?: number | undefined;
            noteID: number;
            page: number;
            limit: number;
        }) => {
            const notes = await this.getNoteCommentsById(args);
            if (notes instanceof Error) {
                return notes;
            }
            const noteResolvers = [];
            for (const note of notes) {
                const r = new NoteResolver(this, {
                    type: "backend",
                    data: note,
                });
                noteResolvers.push(r);
            }
            return noteResolvers;
        },
        /**
         * @unstable
         */
        getLocationsByPlaceIDRandomized: async (args: {
            placeId: number;
            tags?: { key: string; value: string }[];
        }) => {
            const locations = await this.getLocationsByPlaceIDRandomized(args);
            if (locations instanceof Error) {
                return locations;
            }
            return locations.map((l) => new LocationResolver(this, l));
        },
    };
}

// api
export * from "./api/location.ts";
export * from "./api/login.ts";
export * from "./api/nip5.ts";
export * from "./api/note.ts";
export * from "./api/people.ts";
export * from "./api/premium.ts";
export * from "./api/place.ts";
export * from "./api/share_types.ts";
export * from "./api/secure/account.ts";
export type { CalendarEventSummary } from "./api/secure/calendar.ts";
export * from "./api/secure/presign.ts";
export * from "./api/secure/place.ts";
// types
export * from "./models/account.ts";
export * from "./models/calendar.ts";
export * from "./models/chat.ts";
export * from "./models/location.ts";
export * from "./models/metric.ts";
export * from "./models/notification.ts";
export * from "./models/place.ts";
export * from "./models/premium.ts";
export * from "./models/region.ts";
export * from "./models/interest.ts";
export * from "./models/reaction.ts";
export * from "./models/survey.ts";
export type {
    EventInvitationDetail,
    EventInvitationSummary,
    InvitationChannelDelivery,
    InvitationDeliveryCounts,
    InvitationDeliveryStatus,
    InvitationRecipient,
    InvitationSource,
    InvitationTicket,
} from "./models/invitation.ts";
export * from "./models/collection.ts";
export * from "./models/activity.ts";
export * from "./models/todo.ts";
export * from "./models/system.ts";
export * from "./models/ticketing.ts";
export * from "./models/product.ts";
export type { Theme } from "./models/community.ts";
export type { Timezone } from "./models/geo.ts";
// data resolvers
export * from "./resolvers/location.ts";
export * from "./resolvers/user.ts";
// nostr helpers
export * from "./event-handling/parser.ts";
export { followPubkeys, getContactList, isUserAFollowingUserB } from "./nostr-helpers.ts";

////////////////////////////////
// Private/Unexported Helpers //
////////////////////////////////
async function prepareKind0(signer: Signer, metadata: Record<string, unknown>, tags: Tag[] = []) {
    return await prepareNostrEvent(signer, {
        content: JSON.stringify(metadata),
        kind: NostrKind.META_DATA,
        tags,
    });
}

// Relays read for the user's newest kind 0 before a profile save, besides the Satlantis relay.
const PROFILE_SOURCE_RELAYS = ["wss://relay.primal.net", "wss://purplepag.es", "wss://relay.damus.io"];
const PROFILE_SOURCE_TIMEOUT_MS = 3000;

// Kind 0 name fields; updateMyProfile maps them from Satlantis' username/display name itself.
// Fields the api clears when sent empty.
const CLEARABLE_PROFILE_KEYS = ["picture", "about"] as const;
const KIND0_NAME_KEYS = new Set(["name", "display_name", "username", "displayName"]);

const isEmptyProfileValue = (value: unknown) => value === undefined || value === null || value === "";

// Missing, null and "" all mean "not set", so loading an unset field doesn't count as a change.
function sameProfileValue(a: unknown, b: unknown) {
    if (isEmptyProfileValue(a) && isEmptyProfileValue(b)) return true;
    return JSON.stringify(a) === JSON.stringify(b);
}

function withoutEmptyValues(fields: Record<string, unknown>) {
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => !isEmptyProfileValue(value)));
}

// Setting a username also gives the account username@satlantis.io, so nostr clients can show it as
// verified. It replaces an older Satlantis address, which stops resolving to the account (and may
// later resolve to someone else). Not when the account has a NIP-05 from another provider, or when
// the save leaves the username as it was.
export function nip05ForNewUsername(
    metaData: { username?: string; nip05?: string },
    stored: { username?: string; nip05?: string },
    latestKind0: Record<string, unknown>,
): string | undefined {
    const username = metaData.username?.trim();
    if (!username || username === stored.username) return undefined;
    const existing = [metaData.nip05, stored.nip05, latestKind0.nip05];
    if (existing.some(isOtherProviderNip05)) return undefined;
    return `${username}@satlantis.io`;
}

function isOtherProviderNip05(nip05: unknown) {
    if (typeof nip05 !== "string" || nip05.trim() === "") return false;
    return !nip05.trim().toLowerCase().endsWith("@satlantis.io");
}

function parseKind0Content(content: string): Record<string, unknown> {
    try {
        const parsed = JSON.parse(content);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

function convertToLocationCategories(
    locationTags: LocationTag[],
): LocationCategory[] {
    const categoryMap = new Map<LocationCategoryName, Map<string, Set<string>>>();

    locationTags.forEach((tag) => {
        const category = tag.category as unknown as LocationCategoryName;
        if (!categoryMap.has(category)) {
            categoryMap.set(category, new Map<string, Set<string>>());
        }

        const subCategoryMap = categoryMap.get(category)!;
        if (!subCategoryMap.has(tag.key)) {
            subCategoryMap.set(tag.key, new Set<string>());
        }

        subCategoryMap.get(tag.key)!.add(tag.value);
    });

    const locationCategories: LocationCategory[] = Array.from(
        categoryMap.entries(),
    ).map(
        ([name, subCategoryMap]): LocationCategory => ({
            name,
            subCategory: Array.from(subCategoryMap.entries()).map(
                ([key, valueSet]) => ({
                    key,
                    value: Array.from(valueSet),
                }),
            ),
        }),
    );

    return locationCategories;
}
