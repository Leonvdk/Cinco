import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
	return new ImageResponse(
		(
			<div
				style={{
					width: 32,
					height: 32,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					background: "#050505",
					borderRadius: 4,
				}}
			>
				<span
					style={{
						fontSize: 22,
						fontFamily: "monospace",
						fontWeight: 700,
						color: "#ff8c00",
						lineHeight: 1,
						letterSpacing: -1,
					}}
				>
					5
				</span>
				<span
					style={{
						fontSize: 22,
						fontFamily: "monospace",
						fontWeight: 700,
						color: "#ffaa33",
						lineHeight: 1,
						letterSpacing: -1,
					}}
				>
					_
				</span>
			</div>
		),
		{ ...size },
	);
}
