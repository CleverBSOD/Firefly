import type { SiteConfig } from "@/types/siteConfig";
import { resolvePageToggles } from "../utils/page-toggle-utils";
import { resolveSiteLang } from "../utils/site-config-utils";

// 定义站点语言
const SITE_LANG = resolveSiteLang("zh_CN");

// 页面开关配置 - 仅保留与原站一致的页面
const pages = resolvePageToggles({
	// ── 社交 (Social) ──────────────────────────────────
	friends: false,
	guestbook: false,

	// ── 我的 (My) ──────────────────────────────────
	dynamic: false,
	projects: false,
	gallery: false,
	booknav: false,
	bilibili: true,
	bangumi: true,
	vndb: false,
	mal: false,

	// ── 关于 (About) ──────────────────────────────────
	sponsor: false,
});

export const siteConfig: SiteConfig = {
	title: "CleverBSOD的无趣地",
	subtitle: "令和きれいだー。",
	site_url: "https://blog.madoka1003.com",
	description: "圆环图书馆镜像站维护者",
	keywords: [
		"CleverBSOD",
		"blog",
		"技术博客",
		"静态博客",
		"Firefly",
		"Astro",
		"ACGN",
	],
	themeColor: {
		hue: 250,
		defaultMode: "system",
	},
	pageWidth: 100,
	card: {
		border: false,
		followTheme: false,
	},
	favicon: [
		{
			src: "/favicon/avatar.jpg",
		},
	],
	navbar: {
		logo: {
			type: "icon",
			value: "material-symbols:home-outline-rounded",
		},
		title: "CleverBSOD的无趣地",
		widthFull: false,
		menuAlign: "center",
		followTheme: false,
		navbarMode: "fixed",
	},
	siteStartDate: "2025-10-01T08:00:00+08:00",
	timezone: "Asia/Shanghai",
	categoryBar: true,
	categoryStyle: "rectangle",
	tagStyle: "pill",
	foldArticle: true,
	postListLayout: {
		defaultMode: "list",
		mobileDefaultMode: "list",
		coverPosition: "right",
		descriptionLines: 3,
		showStatsIcons: true,
		tagsPosition: "meta",
		tagsBottomStyle: "chip",
		meta: {
			showPublished: true,
			showCategory: true,
			showTags: true,
			tagCount: 0,
			showWords: true,
			showReadingTime: false,
		},
		stats: {
			showPublished: true,
			showWords: true,
			showReadingTime: true,
		},
		grid: {
			masonry: false,
			columnWidth: 320,
			coverFullWidth: false,
		},
	},
	pagination: {
		postsPerPage: 10,
	},
	post: {
		rehypeCallouts: {
			theme: "github",
			enablePythonMarkdownAdmonitions: false,
		},
		showLastModified: true,
		outdatedThreshold: 30,
		share: true,
		postNavigation: true,
		relatedPosts: true,
		randomPosts: true,
		generateOgImages: false,
		immersiveReading: {
			enable: true,
			defaultOn: false,
			tocEnabled: true,
			tocPosition: "left",
		},
	},
	bilibili: {
		// 追番数据已从 blog.madoka1003.com/bangumis 静态复刻到 src/data/bilibili.json；
		// 后续如需自动实时拉取，可填入你的 Bilibili UID 并移除静态 JSON。
		uid: "1779324702",
	},
	bangumi: {
		userId: "kanamemadoka100",
		mode: "dynamic",
		apiUrl: "https://api.bgm.tv",
		subjectBaseUrl: "https://bangumi.tv/subject/",
		categoryOrder: ["anime", "book", "music", "game"],
		nsfw: "hide",
	},
	vndb: {
		userId: "",
		mode: "static",
		downloadCovers: false,
		apiUrl: "https://api.vndb.org/kana",
		vnBaseUrl: "https://vndb.org/",
		apiToken: "",
		nsfw: "hide",
	},
	mal: {
		username: "",
		clientId: "",
		apiUrl: "https://api.myanimelist.net/v2",
		animeBaseUrl: "https://myanimelist.net/anime/",
		mangaBaseUrl: "https://myanimelist.net/manga/",
		nsfw: "hide",
	},
	imageOptimization: {
		formats: "webp",
		quality: 85,
		noReferrerDomains: [
			"*.hdslb.com",
			"*.bilibili.com",
			"*.myanimelist.net",
			"*.vndb.org",
			"*.rains3.com",
			"*.bgm.tv",
		],
	},
	feed: {
		contentMode: "full",
	},
	lang: SITE_LANG,
	pages,
};
