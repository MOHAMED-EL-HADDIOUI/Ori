export function Icon({ name, size = 18, stroke = 1.75, className }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: stroke,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
    focusable: "false",
  };
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.2-3.2" />
      </>
    ),
    hash: (
      <>
        <path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16" />
      </>
    ),
    layers: (
      <>
        <path d="M12 3l9 5-9 5-9-5 9-5z" />
        <path d="M3 12l9 5 9-5" />
        <path d="M3 16l9 5 9-5" />
      </>
    ),
    list: (
      <>
        <path d="M9 7h11M9 12h11M9 17h11" />
        <circle cx="5" cy="7" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="5" cy="17" r="1.2" fill="currentColor" stroke="none" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19a5.5 5.5 0 0111 0" />
        <circle cx="17" cy="9" r="2.4" />
        <path d="M16 19a4.8 4.8 0 014.5-4" />
      </>
    ),
    tag: (
      <>
        <path d="M20 13l-7 7-9-9V4h7l9 9z" />
        <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3l8 3v6c0 5-3.4 8.4-8 9.5C7.4 20.4 4 17 4 12V6l8-3z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
    logout: (
      <>
        <path d="M10 7V5a2 2 0 012-2h7v18h-7a2 2 0 01-2-2v-2" />
        <path d="M4 12h12M13 9l3 3-3 3" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    close: (
      <>
        <path d="M6 6l12 12M18 6L6 18" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M4 16V6a2 2 0 012-2h10" />
      </>
    ),
    thumbUp: (
      <>
        <path d="M8 11v9H5a1 1 0 01-1-1v-7a1 1 0 011-1h3z" />
        <path d="M8 11l3.2-6.2A2 2 0 0113 3.6V8h5.4a2 2 0 011.9 2.5l-1.3 6A2 2 0 0117.1 18H8" />
      </>
    ),
    thumbDown: (
      <>
        <path d="M16 13V4h3a1 1 0 011 1v7a1 1 0 01-1 1h-3z" />
        <path d="M16 13l-3.2 6.2A2 2 0 0111 20.4V16H5.6a2 2 0 01-1.9-2.5l1.3-6A2 2 0 016.9 6H16" />
      </>
    ),
    external: (
      <>
        <path d="M14 5h5v5" />
        <path d="M19 5l-9 9" />
        <path d="M11 5H6a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1v-5" />
      </>
    ),
    check: (
      <>
        <path d="M5 12l5 5 9-9" />
      </>
    ),
    spark: (
      <>
        <path d="M12 3v4M12 17v4M4.9 6.5l2.8 2.8M16.3 14.7l2.8 2.8M3 12h4M17 12h4M4.9 17.5l2.8-2.8M16.3 9.3l2.8-2.8" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 12a8 8 0 10-2.2 5.5" />
        <path d="M20 12V6m0 6h-6" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    eyeOff: (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.6 10.6A3 3 0 0012 15a3 3 0 002.4-4.4" />
        <path d="M9.9 5.2A10.6 10.6 0 0112 5c6.5 0 10 7 10 7a17.4 17.4 0 01-3.2 3.9" />
        <path d="M6.1 6.1A17.6 17.6 0 002 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v5l3 2" />
      </>
    ),
    send: (
      <>
        <path d="M4 12l16-8-6 16-2-6-8-2z" />
      </>
    ),
    download: (
      <>
        <path d="M12 4v12M7 11l5 5 5-5" />
        <path d="M5 19h14" />
      </>
    ),
    alert: (
      <>
        <path d="M12 9v4M12 17h.01" />
        <path d="M10.3 4.7L2.8 17.5A2 2 0 004.5 20.5h15a2 2 0 001.7-3L13.7 4.7a2 2 0 00-3.4 0z" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    plug: (
      <>
        <path d="M9 7v4M15 7v4" />
        <path d="M8 11h8v2a4 4 0 01-4 4h0a4 4 0 01-4-4v-2z" />
        <path d="M12 17v4" />
        <path d="M8 7h8" />
      </>
    ),
    mark: (
      <>
        <path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3z" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
      </>
    ),
    moon: (
      <>
        <path d="M15 3.5A7.5 7.5 0 1019.5 14 6 6 0 0115 3.5z" />
      </>
    ),
  };
  return <svg {...props}>{paths[name]}</svg>;
}

export function Spinner({ size = 16 }) {
  return (
    <svg
      className="spin"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.4" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
