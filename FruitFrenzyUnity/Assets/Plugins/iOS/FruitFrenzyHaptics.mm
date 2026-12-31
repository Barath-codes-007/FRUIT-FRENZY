#if TARGET_OS_IOS
#import <UIKit/UIKit.h>
#import <CoreHaptics/CoreHaptics.h>

static UIImpactFeedbackGenerator *gLightImpact = nil;
static UIImpactFeedbackGenerator *gMediumImpact = nil;
static UIImpactFeedbackGenerator *gHeavyImpact = nil;
static UINotificationFeedbackGenerator *gNotification = nil;
static UISelectionFeedbackGenerator *gSelection = nil;

extern "C" {

void FFHaptics_Init() {
    if (!gLightImpact) {
        gLightImpact = [[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleLight];
        gMediumImpact = [[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleMedium];
        gHeavyImpact = [[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleHeavy];
        gNotification = [[UINotificationFeedbackGenerator alloc] init];
        gSelection = [[UISelectionFeedbackGenerator alloc] init];
    }
    [gLightImpact prepare];
    [gMediumImpact prepare];
    [gHeavyImpact prepare];
    [gNotification prepare];
}

void FFHaptics_PlayImpact(int style) {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!gLightImpact) FFHaptics_Init();
        switch (style) {
            case 0: [gLightImpact impactOccurred]; [gLightImpact prepare]; break;
            case 1: [gMediumImpact impactOccurred]; [gMediumImpact prepare]; break;
            default: [gHeavyImpact impactOccurred]; [gHeavyImpact prepare]; break;
        }
    });
}

void FFHaptics_PlayNotification(int type) {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!gNotification) FFHaptics_Init();
        UINotificationFeedbackType t = UINotificationFeedbackTypeSuccess;
        if (type == 1) t = UINotificationFeedbackTypeWarning;
        else if (type == 2) t = UINotificationFeedbackTypeError;
        [gNotification notificationOccurred:t];
        [gNotification prepare];
    });
}

void FFHaptics_PlaySelection() {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!gSelection) FFHaptics_Init();
        [gSelection selectionChanged];
        [gSelection prepare];
    });
}

}
#endif
