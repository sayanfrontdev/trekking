const requestTypes = {
  booking: "booking request",
  planner: "trip plan",
  contact: "enquiry",
  photo: "traveller photo"
};

export function accountRequest({ reference, type, status, paymentStatus, trip, date, reviewedAt }) {
  const label = requestTypes[type];
  const notification = ["accepted", "rejected", "approved"].includes(status)
    ? `The TREKKING team ${status} your ${label}.`
    : "";
  return { reference, type, status, paymentStatus, trip: trip || (label[0].toUpperCase() + label.slice(1)), date, notification, reviewedAt };
}

export function accountDecisionHub(env, userId) {
  return env.SUBMISSION_HUB.get(env.SUBMISSION_HUB.idFromName(`account-decisions:${userId}`));
}
