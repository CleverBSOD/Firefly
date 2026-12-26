import type { BackgroundWallpaperConfig } from "@/types/backgroundWallpaper";

export const backgroundWallpaper: BackgroundWallpaperConfig = {
	// 与原站一致：全屏模糊壁纸 + 半透明磨砂卡片
	mode: "overlay",
	playerEnable: false,
	src: {
		desktop: "https://api.madoka1003.com/random?type=img&orientation=auto",
		mobile: "https://api.madoka1003.com/random?type=img&orientation=auto",
		playerUrl: "",
	},
	common: {
		dimOpacity: 0.2,
		playerMode: "random",
		homeText: {
			enable: false,
			title: "CleverBSOD的无趣地",
			titleSize: "4.5rem",
			subtitle: ["令和きれいだー。"],
			subtitleSize: "1.5rem",
			typewriter: {
				enable: false,
				speed: 100,
				deleteSpeed: 50,
				pauseTime: 2000,
			},
			linksEnable: false,
			links: [],
		},
		carousel: {
			enable: false,
			interval: 5000,
			transitionEffect: "zoom",
		},
		waves: {
			enable: {
				desktop: false,
				mobile: false,
			},
		},
		gradient: {
			enable: {
				desktop: false,
				mobile: false,
			},
			height: "10%",
		},
	},
	banner: {
		position: "center",
		postInfo: {
			mode: "description",
		},
		navbar: {
			transparentMode: "semi",
			blur: 12,
		},
	},
	overlay: {
		zIndex: -1,
		opacity: 0.8,
		blur: 10,
		cardOpacity: 0.6,
	},
	fullscreen: {
		layout: "classic",
		position: "center",
		navbar: {
			transparentMode: "semifull",
			blur: 12,
		},
		blurRamp: {
			enable: {
				desktop: true,
				mobile: true,
			},
		},
	},
};
