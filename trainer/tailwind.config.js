/** @type {import('tailwindcss').Config} */
export default {
	content: ["./src/mainview/**/*.{html,js,ts,jsx,tsx}"],
	theme: {
		extend: {
			colors: {
				terminal: {
					bg: "#0a0a0a",
					surface: "#111111",
					border: "#1c1c1c",
					muted: "#666666",
					green: "#22c55e",
					red: "#ef4444",
					yellow: "#eab308",
					blue: "#3b82f6",
					purple: "#a855f7",
					cyan: "#06b6d4",
				},
			},
			fontFamily: {
				mono: ["JetBrains Mono", "SF Mono", "Monaco", "Menlo", "monospace"],
				sans: ["Geist", "Inter", "system-ui", "sans-serif"],
			},
		},
	},
	plugins: [],
};
