import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
} from './icons';

export type HudButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type HudButtonSize = 'sm' | 'md' | 'lg';
export type HudButtonArrow = 'none' | 'right' | 'external' | 'left' | 'up';

type BaseProps = {
  variant?: HudButtonVariant;
  size?: HudButtonSize;
  arrow?: HudButtonArrow;
  block?: boolean;
  children: ReactNode;
  className?: string;
};

type ButtonProps = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
    to?: undefined;
    href?: undefined;
  };

type RouterLinkProps = BaseProps &
  Omit<LinkProps, 'to' | 'className' | 'children'> & {
    to: string;
    href?: undefined;
  };

type AnchorProps = BaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> & {
    href: string;
    to?: undefined;
  };

export type HudButtonProps = ButtonProps | RouterLinkProps | AnchorProps;

function Arrow({ dir }: { dir: Exclude<HudButtonArrow, 'none'> }) {
  if (dir === 'left') {
    return <ArrowLeftIcon className="hud-btn__icon hud-btn__icon--left" />;
  }
  if (dir === 'external') {
    return <ArrowUpRightIcon className="hud-btn__icon hud-btn__icon--external" />;
  }
  if (dir === 'up') {
    return <ArrowUpIcon className="hud-btn__icon hud-btn__icon--up" />;
  }
  return <ArrowRightIcon className="hud-btn__icon hud-btn__icon--right" />;
}

/**
 * Custom cut-corner HUD button with a hover sheen, animated arrow and
 * keyboard focus ring. Polymorphic: renders <button>, router <Link> or <a>.
 */
export default function HudButton(props: HudButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    arrow = 'none',
    block = false,
    children,
    className = '',
    ...rest
  } = props;

  const classes = [
    'hud-btn',
    `hud-btn--${variant}`,
    `hud-btn--${size}`,
    block ? 'hud-btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="hud-btn__sheen" aria-hidden="true" />
      <span className="hud-btn__text">{children}</span>
      {arrow !== 'none' && <Arrow dir={arrow} />}
    </>
  );

  if ('to' in props && typeof props.to === 'string') {
    const linkRest = rest as Omit<RouterLinkProps, keyof BaseProps | 'to'>;
    return (
      <Link to={props.to} className={classes} {...linkRest}>
        {content}
      </Link>
    );
  }

  if ('href' in props && typeof props.href === 'string') {
    const anchorRest = rest as Omit<AnchorProps, keyof BaseProps | 'href'>;
    return (
      <a href={props.href} className={classes} {...anchorRest}>
        {content}
      </a>
    );
  }

  const buttonRest = rest as Omit<ButtonProps, keyof BaseProps>;
  return (
    <button type="button" className={classes} {...buttonRest}>
      {content}
    </button>
  );
}
