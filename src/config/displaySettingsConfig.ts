import type { DisplaySettingsConfig } from "../types/displaySettingsConfig";
import { resolveDisplaySettingsConfig } from "../utils/display-settings-utils";

export const displaySettingsConfig: DisplaySettingsConfig =
	resolveDisplaySettingsConfig({
		enable: true,
		themeColorSwitchable: true,
		layoutSwitchable: true,
		cardBorderSwitchable: true,
		cardFollowThemeSwitchable: true,
		wallpaperModeSwitchable: true,
		fullscreenLayoutSwitchable: true,
		wavesSwitchable: false,
		gradientSwitchable: false,
		bannerTitleSwitchable: false,
		bannerCarouselSwitchable: false,
		overlaySwitchable: {
			opacity: true,
			blur: true,
			cardOpacity: true,
		},
		sakuraSwitchable: true,
	});
