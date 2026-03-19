import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
	return new ImageResponse(
		(
			<div
				style={{
					width: 180,
					height: 180,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					background: "#050505",
					borderRadius: 36,
				}}
			>
				<span
					style={{
						fontSize: 120,
						fontFamily: "monospace",
						fontWeight: 700,
						color: "#ff8c00",
						lineHeight: 1,
						letterSpacing: -4,
					}}
				>
					5
				</span>
				<span
					style={{
						fontSize: 120,
						fontFamily: "monospace",
						fontWeight: 700,
						color: "#ffaa33",
						lineHeight: 1,
						letterSpacing: -4,
					}}
				>
					_
				</span>
			</div>
		),
		{ ...size },
	);
}
