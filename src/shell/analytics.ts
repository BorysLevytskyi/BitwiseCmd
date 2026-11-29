import log from 'loglevel';

export type AnalyticsEvent = {
    eventCategory: string,
    eventAction: string,
    eventLabel?: string
};

export type AnalyticsHandler = (evt: AnalyticsEvent) => boolean;

declare global {
    interface Window {
        /** Set by public/analytics.js when analytics is enabled. */
        bitwiseCmdAnalyticsHandler?: AnalyticsHandler;
    }
}

function sendAnalyticsEvent(evt : AnalyticsEvent) {
    const handler = window.bitwiseCmdAnalyticsHandler;
    if(!handler) {
        log.debug('ERROR!!!: Analytics event was not sent. Handler not found');
        return;
    }

    const delivered = handler(evt);
    log.debug('Analytics event sent. Delivery response: ' + delivered, evt)
}

export {sendAnalyticsEvent};
