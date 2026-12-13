import classes from './BrandMark.module.css';

export default function BrandMark({ size = 46 }) {
  return (
    <span
      className={classes.mark}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        className={classes.image}
        src="/brand-mark.png"
        alt=""
        width={size}
        height={size}
        draggable="false"
      />
    </span>
  );
}
