import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M4.75 4.5H13.75C18.9967 4.5 23.25 8.75329 23.25 14C23.25 19.2467 18.9967 23.5 13.75 23.5H4.75V4.5ZM8.75 8.5V19.5H13.75C16.7876 19.5 19.25 17.0376 19.25 14C19.25 10.9624 16.7876 8.5 13.75 8.5H8.75Z"
                fill="currentColor"
            />
            <path
                d="M11.3 10.4L16.3 14L11.3 17.6V15.6L13.7 14L11.3 12.4V10.4Z"
                fill="currentColor"
            />
        </svg>
    );
}
