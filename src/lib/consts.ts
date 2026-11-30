/**
 * source is a string node-name like "Monthly Budget"
 * value is a decimal number
 * currency capture-group is ignored / stripped when processing
 * target is a string node-name like "Regular Subscriptions"
 * color capture-group can be css color name or color-code (hex, rgb, etc.)
 */
export const lineRegex =
  /(?<source>.*)\[(?<value>([0-9,.?]+)|(\([0-9.+\-*/()\s]+\)))(?<currency>[$€£₽¥])?]\s*(?<target>.+?)(\s\[(?<color>.+)])?$/;
