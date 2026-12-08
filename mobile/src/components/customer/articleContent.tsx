import { DomUtils, parseDocument } from "htmlparser2";
import type { ReactNode } from "react";
import { Linking, Text, View } from "react-native";
import { Copy, Photo } from "./ui";
import { webUrl } from "@/services/client";

type AnyNode = ReturnType<typeof parseDocument>["children"][number];

const remoteUrl = (value: string | undefined) => {
  if (!value) return undefined;
  try {
    const url = new URL(value, webUrl);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch { return undefined; }
};
const blocked = new Set(["script", "style", "iframe", "object", "embed", "form", "svg"]);
const structural = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "figure", "img", "table", "tr", "tbody", "thead"]);

const render = (node: AnyNode, key: string): ReactNode => {
  if (DomUtils.isText(node)) return node.data;
  if (!DomUtils.isTag(node) || blocked.has(node.name)) return null;
  if (node.name === "img") {
    const src = remoteUrl(node.attribs.src);
    return src ? <Photo key={key} source={src} label={node.attribs.alt || "Ảnh trong bài viết"} ratio={16 / 9} /> : null;
  }
  if (node.name === "br") return "\n";
  if (node.name === "hr") return null;
  const inline = node.children.every((child) => !DomUtils.isTag(child) || !structural.has(child.name));
  const children = node.children.map((child, index) => render(child, `${key}-${index}`));

  if (node.name === "a" && inline) {
    const url = remoteUrl(node.attribs.href);
    return url ? <Copy key={key} tone="primary" accessibilityRole="link" onPress={() => { void Linking.openURL(url).catch(console.error); }} style={{ textDecorationLine: "underline" }}>{children}</Copy>
      : <Text key={key}>{children}</Text>;
  }
  if (inline) {
    return <Copy key={key} variant={/^h[1-6]$/.test(node.name) ? "heading" : "body"} style={{
      fontWeight: ["strong", "b", "th"].includes(node.name) ? "700" : undefined,
      fontStyle: ["em", "i", "blockquote"].includes(node.name) ? "italic" : undefined,
    }}>{node.name === "li" ? "• " : ""}{children}</Copy>;
  }
  return <View key={key} style={{ gap: 8 }}>{children.map((child, index) =>
    typeof child === "string" ? (child.trim() ? <Copy key={index}>{child}</Copy> : null) : child)}</View>;
};

export const ArticleContent = ({ html }: { html: string }) => <View style={{ gap: 12 }}>
  {parseDocument(html).children.map((node, index) => DomUtils.isText(node)
    ? node.data.trim() ? <Copy key={index}>{node.data}</Copy> : null
    : render(node, String(index)))}
</View>;
