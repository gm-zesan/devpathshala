import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <rect
                x="4"
                y="3.5"
                width="3.8"
                height="17"
                rx="1.1"
                fill="currentColor"
            />
            <path
                d="M10.2 3.5H13.1L20.5 12L13.1 20.5H10.2V16.6H12L16 12L12 7.4H10.2V3.5Z"
                fill="currentColor"
            />
        </svg>
    );
}
