import type { Metadata } from "next";
import { Share_Tech_Mono, Silkscreen, VT323 } from "next/font/google";
import "./globals.css";
import { ConfigBanner } from "@/components/config-banner";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { NoirAtmosphere } from "@/components/noir-atmosphere";
import { Sidebar } from "@/components/sidebar";
import { Toaster } from "sonner";

const vt323 = VT323({
	variable: "--font-vt323",
	subsets: ["latin"],
	weight: "400",
});

const silkscreen = Silkscreen({
	variable: "--font-silkscreen",
	subsets: ["latin"],
	weight: ["400", "700"],
});

const shareTechMono = Share_Tech_Mono({
	variable: "--font-share-tech-mono",
	subsets: ["latin"],
	weight: "400",
});

export const metadata: Metadata = {
	title: "Cinco",
	description: "AI-powered review inspiration from real Google Business reviews",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang="en"
			className={`${vt323.variable} ${silkscreen.variable} ${shareTechMono.variable}`}
		>
			<body>
				<ConvexClientProvider>
					<NoirAtmosphere />
					<div className="relative z-2 flex h-dvh overflow-hidden">
						<Sidebar />
						<div className="flex min-w-0 flex-1 flex-col overflow-hidden">
							<ConfigBanner />
							<main className="flex-1 overflow-y-auto">{children}</main>
						</div>
					</div>
					<Toaster
					position="bottom-center"
					toastOptions={{
						style: {
							fontFamily: "var(--font-sans)",
							boxShadow: "var(--shadow-toast)",
							background: "#0c0a08",
							color: "#f5e6c8",
							border: "1px solid #2a2015",
						},
					}}
					/>
				</ConvexClientProvider>
			</body>
		</html>
	);
}
