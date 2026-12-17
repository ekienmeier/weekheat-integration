// frontend/src/elements/define.js
function defineElement(tag, element) {
  if (!tag.startsWith("weekheat-")) throw new Error(`Weekheat's tags start with weekheat-: ${tag}`);
  if (customElements.get(tag)) return false;
  customElements.define(tag, element);
  return true;
}

// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = /* @__PURE__ */ Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t5, e5, o5) {
    if (this._$cssResult$ = true, o5 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t5, this.t = e5;
  }
  get styleSheet() {
    let t5 = this.o;
    const s5 = this.t;
    if (e && void 0 === t5) {
      const e5 = void 0 !== s5 && 1 === s5.length;
      e5 && (t5 = o.get(s5)), void 0 === t5 && ((this.o = t5 = new CSSStyleSheet()).replaceSync(this.cssText), e5 && o.set(s5, t5));
    }
    return t5;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t5) => new n("string" == typeof t5 ? t5 : t5 + "", void 0, s);
var i = (t5, ...e5) => {
  const o5 = 1 === t5.length ? t5[0] : e5.reduce((e6, s5, o6) => e6 + ((t6) => {
    if (true === t6._$cssResult$) return t6.cssText;
    if ("number" == typeof t6) return t6;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t6 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s5) + t5[o6 + 1], t5[0]);
  return new n(o5, t5, s);
};
var S = (s5, o5) => {
  if (e) s5.adoptedStyleSheets = o5.map((t5) => t5 instanceof CSSStyleSheet ? t5 : t5.styleSheet);
  else for (const e5 of o5) {
    const o6 = document.createElement("style"), n4 = t.litNonce;
    void 0 !== n4 && o6.setAttribute("nonce", n4), o6.textContent = e5.cssText, s5.appendChild(o6);
  }
};
var c = e ? (t5) => t5 : (t5) => t5 instanceof CSSStyleSheet ? ((t6) => {
  let e5 = "";
  for (const s5 of t6.cssRules) e5 += s5.cssText;
  return r(e5);
})(t5) : t5;

// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t5, s5) => t5;
var u = { toAttribute(t5, s5) {
  switch (s5) {
    case Boolean:
      t5 = t5 ? l : null;
      break;
    case Object:
    case Array:
      t5 = null == t5 ? t5 : JSON.stringify(t5);
  }
  return t5;
}, fromAttribute(t5, s5) {
  let i7 = t5;
  switch (s5) {
    case Boolean:
      i7 = null !== t5;
      break;
    case Number:
      i7 = null === t5 ? null : Number(t5);
      break;
    case Object:
    case Array:
      try {
        i7 = JSON.parse(t5);
      } catch (t6) {
        i7 = null;
      }
  }
  return i7;
} };
var f = (t5, s5) => !i2(t5, s5);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var y = class extends HTMLElement {
  static addInitializer(t5) {
    this._$Ei(), (this.l ??= []).push(t5);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t5, s5 = b) {
    if (s5.state && (s5.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t5) && ((s5 = Object.create(s5)).wrapped = true), this.elementProperties.set(t5, s5), !s5.noAccessor) {
      const i7 = /* @__PURE__ */ Symbol(), h4 = this.getPropertyDescriptor(t5, i7, s5);
      void 0 !== h4 && e2(this.prototype, t5, h4);
    }
  }
  static getPropertyDescriptor(t5, s5, i7) {
    const { get: e5, set: r4 } = h(this.prototype, t5) ?? { get() {
      return this[s5];
    }, set(t6) {
      this[s5] = t6;
    } };
    return { get: e5, set(s6) {
      const h4 = e5?.call(this);
      r4?.call(this, s6), this.requestUpdate(t5, h4, i7);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t5) {
    return this.elementProperties.get(t5) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t5 = n2(this);
    t5.finalize(), void 0 !== t5.l && (this.l = [...t5.l]), this.elementProperties = new Map(t5.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t6 = this.properties, s5 = [...r2(t6), ...o2(t6)];
      for (const i7 of s5) this.createProperty(i7, t6[i7]);
    }
    const t5 = this[Symbol.metadata];
    if (null !== t5) {
      const s5 = litPropertyMetadata.get(t5);
      if (void 0 !== s5) for (const [t6, i7] of s5) this.elementProperties.set(t6, i7);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t6, s5] of this.elementProperties) {
      const i7 = this._$Eu(t6, s5);
      void 0 !== i7 && this._$Eh.set(i7, t6);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s5) {
    const i7 = [];
    if (Array.isArray(s5)) {
      const e5 = new Set(s5.flat(1 / 0).reverse());
      for (const s6 of e5) i7.unshift(c(s6));
    } else void 0 !== s5 && i7.push(c(s5));
    return i7;
  }
  static _$Eu(t5, s5) {
    const i7 = s5.attribute;
    return false === i7 ? void 0 : "string" == typeof i7 ? i7 : "string" == typeof t5 ? t5.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t5) => this.enableUpdating = t5), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t5) => t5(this));
  }
  addController(t5) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t5), void 0 !== this.renderRoot && this.isConnected && t5.hostConnected?.();
  }
  removeController(t5) {
    this._$EO?.delete(t5);
  }
  _$E_() {
    const t5 = /* @__PURE__ */ new Map(), s5 = this.constructor.elementProperties;
    for (const i7 of s5.keys()) this.hasOwnProperty(i7) && (t5.set(i7, this[i7]), delete this[i7]);
    t5.size > 0 && (this._$Ep = t5);
  }
  createRenderRoot() {
    const t5 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t5, this.constructor.elementStyles), t5;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t5) => t5.hostConnected?.());
  }
  enableUpdating(t5) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t5) => t5.hostDisconnected?.());
  }
  attributeChangedCallback(t5, s5, i7) {
    this._$AK(t5, i7);
  }
  _$ET(t5, s5) {
    const i7 = this.constructor.elementProperties.get(t5), e5 = this.constructor._$Eu(t5, i7);
    if (void 0 !== e5 && true === i7.reflect) {
      const h4 = (void 0 !== i7.converter?.toAttribute ? i7.converter : u).toAttribute(s5, i7.type);
      this._$Em = t5, null == h4 ? this.removeAttribute(e5) : this.setAttribute(e5, h4), this._$Em = null;
    }
  }
  _$AK(t5, s5) {
    const i7 = this.constructor, e5 = i7._$Eh.get(t5);
    if (void 0 !== e5 && this._$Em !== e5) {
      const t6 = i7.getPropertyOptions(e5), h4 = "function" == typeof t6.converter ? { fromAttribute: t6.converter } : void 0 !== t6.converter?.fromAttribute ? t6.converter : u;
      this._$Em = e5;
      const r4 = h4.fromAttribute(s5, t6.type);
      this[e5] = r4 ?? this._$Ej?.get(e5) ?? r4, this._$Em = null;
    }
  }
  requestUpdate(t5, s5, i7, e5 = false, h4) {
    if (void 0 !== t5) {
      const r4 = this.constructor;
      if (false === e5 && (h4 = this[t5]), i7 ??= r4.getPropertyOptions(t5), !((i7.hasChanged ?? f)(h4, s5) || i7.useDefault && i7.reflect && h4 === this._$Ej?.get(t5) && !this.hasAttribute(r4._$Eu(t5, i7)))) return;
      this.C(t5, s5, i7);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t5, s5, { useDefault: i7, reflect: e5, wrapped: h4 }, r4) {
    i7 && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t5) && (this._$Ej.set(t5, r4 ?? s5 ?? this[t5]), true !== h4 || void 0 !== r4) || (this._$AL.has(t5) || (this.hasUpdated || i7 || (s5 = void 0), this._$AL.set(t5, s5)), true === e5 && this._$Em !== t5 && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t5));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t6) {
      Promise.reject(t6);
    }
    const t5 = this.scheduleUpdate();
    return null != t5 && await t5, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [t7, s6] of this._$Ep) this[t7] = s6;
        this._$Ep = void 0;
      }
      const t6 = this.constructor.elementProperties;
      if (t6.size > 0) for (const [s6, i7] of t6) {
        const { wrapped: t7 } = i7, e5 = this[s6];
        true !== t7 || this._$AL.has(s6) || void 0 === e5 || this.C(s6, void 0, i7, e5);
      }
    }
    let t5 = false;
    const s5 = this._$AL;
    try {
      t5 = this.shouldUpdate(s5), t5 ? (this.willUpdate(s5), this._$EO?.forEach((t6) => t6.hostUpdate?.()), this.update(s5)) : this._$EM();
    } catch (s6) {
      throw t5 = false, this._$EM(), s6;
    }
    t5 && this._$AE(s5);
  }
  willUpdate(t5) {
  }
  _$AE(t5) {
    this._$EO?.forEach((t6) => t6.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t5)), this.updated(t5);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t5) {
    return true;
  }
  update(t5) {
    this._$Eq &&= this._$Eq.forEach((t6) => this._$ET(t6, this[t6])), this._$EM();
  }
  updated(t5) {
  }
  firstUpdated(t5) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ??= []).push("2.1.2");

// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t5) => t5;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t5) => t5 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t5) => null === t5 || "object" != typeof t5 && "function" != typeof t5;
var u2 = Array.isArray;
var d2 = (t5) => u2(t5) || "function" == typeof t5?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t5) => (i7, ...s5) => ({ _$litType$: t5, strings: i7, values: s5 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = /* @__PURE__ */ Symbol.for("lit-noChange");
var A = /* @__PURE__ */ Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t5, i7) {
  if (!u2(t5) || !t5.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i7) : i7;
}
var N = (t5, i7) => {
  const s5 = t5.length - 1, e5 = [];
  let n4, l3 = 2 === i7 ? "<svg>" : 3 === i7 ? "<math>" : "", c5 = v;
  for (let i8 = 0; i8 < s5; i8++) {
    const s6 = t5[i8];
    let a3, u5, d3 = -1, f3 = 0;
    for (; f3 < s6.length && (c5.lastIndex = f3, u5 = c5.exec(s6), null !== u5); ) f3 = c5.lastIndex, c5 === v ? "!--" === u5[1] ? c5 = _ : void 0 !== u5[1] ? c5 = m : void 0 !== u5[2] ? (y2.test(u5[2]) && (n4 = RegExp("</" + u5[2], "g")), c5 = p2) : void 0 !== u5[3] && (c5 = p2) : c5 === p2 ? ">" === u5[0] ? (c5 = n4 ?? v, d3 = -1) : void 0 === u5[1] ? d3 = -2 : (d3 = c5.lastIndex - u5[2].length, a3 = u5[1], c5 = void 0 === u5[3] ? p2 : '"' === u5[3] ? $ : g) : c5 === $ || c5 === g ? c5 = p2 : c5 === _ || c5 === m ? c5 = v : (c5 = p2, n4 = void 0);
    const x2 = c5 === p2 && t5[i8 + 1].startsWith("/>") ? " " : "";
    l3 += c5 === v ? s6 + r3 : d3 >= 0 ? (e5.push(a3), s6.slice(0, d3) + h2 + s6.slice(d3) + o3 + x2) : s6 + o3 + (-2 === d3 ? i8 : x2);
  }
  return [V(t5, l3 + (t5[s5] || "<?>") + (2 === i7 ? "</svg>" : 3 === i7 ? "</math>" : "")), e5];
};
var S2 = class _S {
  constructor({ strings: t5, _$litType$: i7 }, e5) {
    let r4;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u5 = t5.length - 1, d3 = this.parts, [f3, v3] = N(t5, i7);
    if (this.el = _S.createElement(f3, e5), P.currentNode = this.el.content, 2 === i7 || 3 === i7) {
      const t6 = this.el.content.firstChild;
      t6.replaceWith(...t6.childNodes);
    }
    for (; null !== (r4 = P.nextNode()) && d3.length < u5; ) {
      if (1 === r4.nodeType) {
        if (r4.hasAttributes()) for (const t6 of r4.getAttributeNames()) if (t6.endsWith(h2)) {
          const i8 = v3[a3++], s5 = r4.getAttribute(t6).split(o3), e6 = /([.?@])?(.*)/.exec(i8);
          d3.push({ type: 1, index: l3, name: e6[2], strings: s5, ctor: "." === e6[1] ? I : "?" === e6[1] ? L : "@" === e6[1] ? z : H }), r4.removeAttribute(t6);
        } else t6.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r4.removeAttribute(t6));
        if (y2.test(r4.tagName)) {
          const t6 = r4.textContent.split(o3), i8 = t6.length - 1;
          if (i8 > 0) {
            r4.textContent = s2 ? s2.emptyScript : "";
            for (let s5 = 0; s5 < i8; s5++) r4.append(t6[s5], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r4.append(t6[i8], c3());
          }
        }
      } else if (8 === r4.nodeType) if (r4.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t6 = -1;
        for (; -1 !== (t6 = r4.data.indexOf(o3, t6 + 1)); ) d3.push({ type: 7, index: l3 }), t6 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t5, i7) {
    const s5 = l2.createElement("template");
    return s5.innerHTML = t5, s5;
  }
};
function M(t5, i7, s5 = t5, e5) {
  if (i7 === E) return i7;
  let h4 = void 0 !== e5 ? s5._$Co?.[e5] : s5._$Cl;
  const o5 = a2(i7) ? void 0 : i7._$litDirective$;
  return h4?.constructor !== o5 && (h4?._$AO?.(false), void 0 === o5 ? h4 = void 0 : (h4 = new o5(t5), h4._$AT(t5, s5, e5)), void 0 !== e5 ? (s5._$Co ??= [])[e5] = h4 : s5._$Cl = h4), void 0 !== h4 && (i7 = M(t5, h4._$AS(t5, i7.values), h4, e5)), i7;
}
var R = class {
  constructor(t5, i7) {
    this._$AV = [], this._$AN = void 0, this._$AD = t5, this._$AM = i7;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t5) {
    const { el: { content: i7 }, parts: s5 } = this._$AD, e5 = (t5?.creationScope ?? l2).importNode(i7, true);
    P.currentNode = e5;
    let h4 = P.nextNode(), o5 = 0, n4 = 0, r4 = s5[0];
    for (; void 0 !== r4; ) {
      if (o5 === r4.index) {
        let i8;
        2 === r4.type ? i8 = new k(h4, h4.nextSibling, this, t5) : 1 === r4.type ? i8 = new r4.ctor(h4, r4.name, r4.strings, this, t5) : 6 === r4.type && (i8 = new Z(h4, this, t5)), this._$AV.push(i8), r4 = s5[++n4];
      }
      o5 !== r4?.index && (h4 = P.nextNode(), o5++);
    }
    return P.currentNode = l2, e5;
  }
  p(t5) {
    let i7 = 0;
    for (const s5 of this._$AV) void 0 !== s5 && (void 0 !== s5.strings ? (s5._$AI(t5, s5, i7), i7 += s5.strings.length - 2) : s5._$AI(t5[i7])), i7++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t5, i7, s5, e5) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t5, this._$AB = i7, this._$AM = s5, this.options = e5, this._$Cv = e5?.isConnected ?? true;
  }
  get parentNode() {
    let t5 = this._$AA.parentNode;
    const i7 = this._$AM;
    return void 0 !== i7 && 11 === t5?.nodeType && (t5 = i7.parentNode), t5;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t5, i7 = this) {
    t5 = M(this, t5, i7), a2(t5) ? t5 === A || null == t5 || "" === t5 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t5 !== this._$AH && t5 !== E && this._(t5) : void 0 !== t5._$litType$ ? this.$(t5) : void 0 !== t5.nodeType ? this.T(t5) : d2(t5) ? this.k(t5) : this._(t5);
  }
  O(t5) {
    return this._$AA.parentNode.insertBefore(t5, this._$AB);
  }
  T(t5) {
    this._$AH !== t5 && (this._$AR(), this._$AH = this.O(t5));
  }
  _(t5) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t5 : this.T(l2.createTextNode(t5)), this._$AH = t5;
  }
  $(t5) {
    const { values: i7, _$litType$: s5 } = t5, e5 = "number" == typeof s5 ? this._$AC(t5) : (void 0 === s5.el && (s5.el = S2.createElement(V(s5.h, s5.h[0]), this.options)), s5);
    if (this._$AH?._$AD === e5) this._$AH.p(i7);
    else {
      const t6 = new R(e5, this), s6 = t6.u(this.options);
      t6.p(i7), this.T(s6), this._$AH = t6;
    }
  }
  _$AC(t5) {
    let i7 = C.get(t5.strings);
    return void 0 === i7 && C.set(t5.strings, i7 = new S2(t5)), i7;
  }
  k(t5) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i7 = this._$AH;
    let s5, e5 = 0;
    for (const h4 of t5) e5 === i7.length ? i7.push(s5 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s5 = i7[e5], s5._$AI(h4), e5++;
    e5 < i7.length && (this._$AR(s5 && s5._$AB.nextSibling, e5), i7.length = e5);
  }
  _$AR(t5 = this._$AA.nextSibling, s5) {
    for (this._$AP?.(false, true, s5); t5 !== this._$AB; ) {
      const s6 = i3(t5).nextSibling;
      i3(t5).remove(), t5 = s6;
    }
  }
  setConnected(t5) {
    void 0 === this._$AM && (this._$Cv = t5, this._$AP?.(t5));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t5, i7, s5, e5, h4) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t5, this.name = i7, this._$AM = e5, this.options = h4, s5.length > 2 || "" !== s5[0] || "" !== s5[1] ? (this._$AH = Array(s5.length - 1).fill(new String()), this.strings = s5) : this._$AH = A;
  }
  _$AI(t5, i7 = this, s5, e5) {
    const h4 = this.strings;
    let o5 = false;
    if (void 0 === h4) t5 = M(this, t5, i7, 0), o5 = !a2(t5) || t5 !== this._$AH && t5 !== E, o5 && (this._$AH = t5);
    else {
      const e6 = t5;
      let n4, r4;
      for (t5 = h4[0], n4 = 0; n4 < h4.length - 1; n4++) r4 = M(this, e6[s5 + n4], i7, n4), r4 === E && (r4 = this._$AH[n4]), o5 ||= !a2(r4) || r4 !== this._$AH[n4], r4 === A ? t5 = A : t5 !== A && (t5 += (r4 ?? "") + h4[n4 + 1]), this._$AH[n4] = r4;
    }
    o5 && !e5 && this.j(t5);
  }
  j(t5) {
    t5 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t5 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t5) {
    this.element[this.name] = t5 === A ? void 0 : t5;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t5) {
    this.element.toggleAttribute(this.name, !!t5 && t5 !== A);
  }
};
var z = class extends H {
  constructor(t5, i7, s5, e5, h4) {
    super(t5, i7, s5, e5, h4), this.type = 5;
  }
  _$AI(t5, i7 = this) {
    if ((t5 = M(this, t5, i7, 0) ?? A) === E) return;
    const s5 = this._$AH, e5 = t5 === A && s5 !== A || t5.capture !== s5.capture || t5.once !== s5.once || t5.passive !== s5.passive, h4 = t5 !== A && (s5 === A || e5);
    e5 && this.element.removeEventListener(this.name, this, s5), h4 && this.element.addEventListener(this.name, this, t5), this._$AH = t5;
  }
  handleEvent(t5) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t5) : this._$AH.handleEvent(t5);
  }
};
var Z = class {
  constructor(t5, i7, s5) {
    this.element = t5, this.type = 6, this._$AN = void 0, this._$AM = i7, this.options = s5;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t5) {
    M(this, t5);
  }
};
var j = { M: h2, P: o3, A: n3, C: 1, L: N, R, D: d2, V: M, I: k, H, N: L, U: z, B: I, F: Z };
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ??= []).push("3.3.3");
var D = (t5, i7, s5) => {
  const e5 = s5?.renderBefore ?? i7;
  let h4 = e5._$litPart$;
  if (void 0 === h4) {
    const t6 = s5?.renderBefore ?? null;
    e5._$litPart$ = h4 = new k(i7.insertBefore(c3(), t6), t6, void 0, s5 ?? {});
  }
  return h4._$AI(t5), h4;
};

// node_modules/.pnpm/lit-element@4.2.2/node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t5 = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t5.firstChild, t5;
  }
  update(t5) {
    const r4 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t5), this._$Do = D(r4, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ??= []).push("4.2.2");

// frontend/src/domain/dial.js
var DIAL = { cx: 100, cy: 100, radius: 80, start: 135, sweep: 270 };
function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
function snap(value, { low, high, step }) {
  return clamp(Math.round(value / step) * step, low, high);
}
function dialAngle(value, low, high) {
  return DIAL.start + clamp((value - low) / (high - low), 0, 1) * DIAL.sweep;
}
function dialPoint(angle, radius = DIAL.radius) {
  const rad = angle * Math.PI / 180;
  return [DIAL.cx + radius * Math.cos(rad), DIAL.cy + radius * Math.sin(rad)];
}
function dialArc(from, to, radius = DIAL.radius) {
  const [x1, y1] = dialPoint(from, radius).map((value) => value.toFixed(2));
  const [x2, y22] = dialPoint(to, radius).map((value) => value.toFixed(2));
  const large = to - from > 180 ? 1 : 0;
  return `M${x1} ${y1}A${radius} ${radius} 0 ${large} 1 ${x2} ${y22}`;
}
function dialValue(x2, y3, scale) {
  const degrees = Math.atan2(y3 - DIAL.cy, x2 - DIAL.cx) * 180 / Math.PI;
  let along = ((degrees - DIAL.start) % 360 + 360) % 360;
  if (along > DIAL.sweep) along = along > DIAL.sweep + (360 - DIAL.sweep) / 2 ? 0 : DIAL.sweep;
  return snap(scale.low + along / DIAL.sweep * (scale.high - scale.low), scale);
}
function sliderValue(fraction, scale) {
  return snap(scale.low + clamp(fraction, 0, 1) * (scale.high - scale.low), scale);
}
function sliderPercent(value, { low, high }) {
  return clamp((value - low) / (high - low) * 100, 0, 100).toFixed(2);
}

// frontend/src/state/selectors.js
function scaleOf(state) {
  const limits = state.snapshot?.limits ?? { min_c: 5, max_c: 30, step_c: 0.5, off_c: 5 };
  return { low: limits.min_c, high: limits.max_c, step: limits.step_c, off: limits.off_c };
}
function snapped(state, value) {
  return snap(value, scaleOf(state));
}
function roomsInOrder(state) {
  const rooms = state.snapshot?.rooms ?? [];
  if (!state.order) return rooms;
  const position = (room) => {
    const index = state.order?.indexOf(room.id) ?? -1;
    return index < 0 ? Infinity : index;
  };
  return [...rooms].sort((one, other) => position(one) - position(other));
}
function findRoom(state, id) {
  return state.snapshot?.rooms.find((room) => room.id === id);
}
function selectedOf(state, room) {
  const chosen = state.ui.selected[room.id] ?? "";
  return room.thermostats.includes(chosen) ? chosen : "";
}
function settingOf(state, { room, th }) {
  const same = (item) => item != null && item.room === room && item.th === th;
  if (same(state.drag)) return state.drag?.value ?? null;
  return same(state.pending) ? state.pending?.value ?? null : null;
}
function shownValue(state, room, th) {
  const setting = settingOf(state, { room: room.id, th });
  if (setting != null) return setting;
  if (!th) return room.now.status?.setpoint_c ?? null;
  const own = room.now.thermostats.find((each) => each.status.entity_id === th);
  return own?.status.setpoint_c ?? null;
}
function differingValues(state, room) {
  if (settingOf(state, { room: room.id, th: "" }) != null) return null;
  const values = room.now.thermostats.map((each) => each.status.setpoint_c).filter((value) => typeof value === "number");
  const rounded = new Set(values.map((value) => value.toFixed(1)));
  return rounded.size > 1 ? values : null;
}
function canSet(room, th) {
  return room.heating_on && (room.scheduled || th !== "");
}
var DAYS_PER_PAGE = 7;
function dayPageOf(state) {
  const all = state.snapshot?.days ?? [];
  const pages = Math.max(1, Math.ceil(all.length / DAYS_PER_PAGE));
  const page = Math.min(Math.max(0, state.ui.dayPage), pages - 1);
  return { days: all.slice(page * DAYS_PER_PAGE, (page + 1) * DAYS_PER_PAGE), page, pages };
}

// frontend/src/state/actions/attempt.js
async function attempt(ctx, action) {
  try {
    await action();
    ctx.store.update({ message: null });
    return true;
  } catch (error) {
    console.warn("Weekheat:", error);
    ctx.store.update({ message: messageOf(error) });
    return false;
  }
}
var CODES = [
  "not_running",
  "unknown_room",
  "plans_changed",
  "plans_invalid",
  "week_changed",
  "week_invalid",
  "invalid_order",
  "no_calendar",
  "read_only",
  "several_days",
  "unauthorized"
];
function messageOf(error) {
  const { message, code } = (
    /** @type {{message?: unknown, code?: unknown}} */
    error ?? {}
  );
  const words = typeof message === "string" && message ? message : String(error);
  return { code: typeof code === "string" && CODES.includes(code) ? code : null, words };
}
function dismiss(ctx) {
  ctx.store.update({ message: null });
}

// frontend/src/state/actions/rooms.js
function toggleRoom(ctx, id) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ open: ui.open === id ? null : id, confirming: null });
}
function selectThermostat(ctx, room, th) {
  const { selected } = ctx.store.state.ui;
  ctx.store.updateUi({ selected: { ...selected, [room]: th } });
}
async function toggleHeating(ctx, id) {
  const room = findRoom(ctx.store.state, id);
  const entity = room?.entities.climate;
  if (!room || !entity) return false;
  return attempt(ctx, () => ctx.gateway.setHeating(entity, !room.heating_on));
}
async function toggleScheduled(ctx, id) {
  const room = findRoom(ctx.store.state, id);
  const entity = room?.entities.schedule;
  if (!room || !entity) return false;
  const asking = `schedule:${id}`;
  const takesOver = room.imported && !room.scheduled;
  if (takesOver && ctx.store.state.ui.confirming !== asking) {
    ctx.store.updateUi({ confirming: asking });
    return false;
  }
  ctx.store.updateUi({ confirming: null });
  return attempt(ctx, () => ctx.gateway.setScheduled(entity, !room.scheduled));
}
async function backToPlan(ctx, id) {
  const room = findRoom(ctx.store.state, id);
  const entity = room?.entities.back_to_plan;
  if (!room || !entity) return false;
  ctx.store.update({ pending: null, drag: null });
  return attempt(ctx, () => ctx.gateway.backToPlan(entity));
}
function showRoom(ctx, id, tab) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ open: id, tab: { ...ui.tab, [id]: tab }, arranging: false });
}

// frontend/src/api/messages.js
var isString = (value) => typeof value === "string" ? "" : "a string";
var isNumber = (value) => typeof value === "number" ? "" : "a number";
var isBoolean = (value) => typeof value === "boolean" ? "" : "true or false";
var orNull = (check) => (value) => value === null ? "" : check(value);
function shape(fields) {
  return (value) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return "an object";
    const record = (
      /** @type {Record<string, unknown>} */
      value
    );
    const found = Object.entries(fields).map(([key, check]) => [key, check(record[key])]);
    const wrong = found.find(([, problem]) => problem);
    return wrong ? `${wrong[0]}: ${wrong[1]}` : "";
  };
}
function listOf(check) {
  return (value) => {
    if (!Array.isArray(value)) return "a list";
    const index = value.findIndex((item) => check(item));
    return index < 0 ? "" : `[${index}] ${check(value[index])}`;
  };
}
var STATUS = shape({
  state: isString,
  setpoint_c: isNumber,
  current_c: orNull(isNumber),
  is_heating: isBoolean,
  is_manual: isBoolean,
  unreachable: isNumber
});
var THERMOSTAT = shape({
  name: isString,
  status: shape({
    entity_id: isString,
    is_available: isBoolean,
    is_off: isBoolean,
    setpoint_c: orNull(isNumber),
    current_c: orNull(isNumber),
    is_heating: isBoolean,
    is_manual: isBoolean
  })
});
var NOW = shape({
  status: orNull(STATUS),
  plan_c: orNull(isNumber),
  thermostats: listOf(THERMOSTAT),
  plan_today: orNull(isString),
  next_change: orNull(shape({ at: isString, setpoint_c: isNumber }))
});
function recordOf(check) {
  return (value) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return "an object";
    const wrong = Object.entries(value).find(([, item]) => check(item));
    return wrong ? `${wrong[0]}: ${check(wrong[1])}` : "";
  };
}
var PLANS = shape({
  plans: listOf(shape({ id: isString, name: isString })),
  day_types: recordOf(isString),
  holiday: isString,
  own_weekdays: recordOf(isString)
});
var ROOM = shape({
  id: isString,
  name: isString,
  thermostats: listOf(isString),
  entities: shape({
    climate: orNull(isString),
    schedule: orNull(isString),
    back_to_plan: orNull(isString)
  }),
  imported: isBoolean,
  heating_on: isBoolean,
  scheduled: isBoolean,
  now: NOW,
  plans: PLANS,
  revision: isString
});
var DAY = shape({
  date: isString,
  label: shape({ day_type: isString, reason: isString, words: orNull(isString) }),
  exception: orNull(shape({ kind: isString })),
  rooms: listOf(shape({ room_id: isString, plan_id: isString, reason: isString }))
});
var WEEK = shape({
  day_types: listOf(shape({ id: isString, name: isString })),
  weekdays: recordOf(isString)
});
var SETTINGS = shape({
  exceptions_calendar: orNull(isString),
  holiday_calendar: orNull(isString),
  keyword_calendars: listOf(isString),
  workday_sensor: orNull(isString),
  exercise_weekday: orNull(isString),
  exercise_time: isString
});
var SNAPSHOT = shape({
  version: isString,
  running: isBoolean,
  is_admin: isBoolean,
  limits: shape({ min_c: isNumber, max_c: isNumber, step_c: isNumber, off_c: isNumber }),
  rooms: listOf(ROOM),
  days: listOf(DAY),
  week: orNull(WEEK),
  week_revision: orNull(isString),
  settings: orNull(SETTINGS)
});
function readSnapshot(received) {
  const problem = SNAPSHOT(received);
  if (problem) throw new TypeError(`Weekheat's snapshot does not fit: ${problem}`);
  return (
    /** @type {Snapshot} */
    received
  );
}

// frontend/src/api/gateway.js
var Gateway = class {
  /** A gateway without Home Assistant yet. */
  constructor() {
    this.hass = null;
  }
  /**
   * Use a newer `hass` object: Home Assistant gives a new one on every state change.
   * @param {Hass} hass
   */
  use(hass) {
    this.hass = hass;
  }
  /**
   * Follow Weekheat's snapshot: `onSnapshot` gets each one, checked; `onError` gets a snapshot
   * that does not fit or a refused subscription.
   * @param {(snapshot: import('./messages.js').Snapshot) => void} onSnapshot
   * @param {(error: unknown) => void} onError
   * @returns {Promise<() => Promise<void>>} what ends the subscription
   */
  async subscribe(onSnapshot, onError) {
    if (!this.hass) throw new Error("Weekheat: no Home Assistant yet");
    const receive = (message) => {
      try {
        onSnapshot(readSnapshot(message.snapshot));
      } catch (error) {
        onError(error);
      }
    };
    return this.hass.connection.subscribeMessage(receive, { type: "weekheat/subscribe" });
  }
  /**
   * Call one of Home Assistant's actions on an entity.
   * @param {string} action "domain.service"
   * @param {string} entityId
   * @param {object} [data]
   * @returns {Promise<unknown>} rejects with Home Assistant's error (its `message` says why)
   */
  async act(action, entityId, data = {}) {
    if (!this.hass) throw new Error("Weekheat: no Home Assistant yet");
    const [domain, service] = action.split(".");
    return this.hass.callService(domain, service, data, { entity_id: entityId });
  }
  /**
   * Set a climate entity's setpoint: a room's (Weekheat's runtime then sets its thermostats) or
   * one thermostat's own (a change by hand, as the runtime treats it).
   * @param {string} entityId
   * @param {number} setpoint in °C
   * @returns {Promise<unknown>}
   */
  setTemperature(entityId, setpoint) {
    return this.act("climate.set_temperature", entityId, { temperature: setpoint });
  }
  /**
   * Switch a room's heating on or off (its climate entity's HVAC mode).
   * @param {string} entityId the room's climate entity
   * @param {boolean} on
   * @returns {Promise<unknown>}
   */
  setHeating(entityId, on) {
    return this.act("climate.set_hvac_mode", entityId, { hvac_mode: on ? "heat" : "off" });
  }
  /**
   * Switch a room's *Zeitplan* on or off.
   * @param {string} entityId the room's switch
   * @param {boolean} on
   * @returns {Promise<unknown>}
   */
  setScheduled(entityId, on) {
    return this.act(on ? "switch.turn_on" : "switch.turn_off", entityId);
  }
  /**
   * Press a room's *Zurück zum Plan*.
   * @param {string} entityId the room's button
   * @returns {Promise<unknown>}
   */
  backToPlan(entityId) {
    return this.act("button.press", entityId);
  }
  /**
   * Save a room's plans and week (administrators), edited from `revision`.
   * @param {string} roomId
   * @param {string} revision
   * @param {import('./messages.js').PlansJson} plans
   * @returns {Promise<string>} their new revision
   */
  async savePlans(roomId, revision, plans) {
    if (!this.hass) throw new Error("Weekheat: no Home Assistant yet");
    const message = { type: "weekheat/plans/save", room_id: roomId, revision, plans };
    const answer = (
      /** @type {{revision: string}} */
      await this.hass.callWS(message)
    );
    return answer.revision;
  }
  /**
   * Save the home's week (administrators), edited from `revision`.
   * @param {string} revision
   * @param {import('./messages.js').WeekJson} week
   * @returns {Promise<string>} its new revision
   */
  async saveWeek(revision, week) {
    if (!this.hass) throw new Error("Weekheat: no Home Assistant yet");
    const message = { type: "weekheat/week/save", revision, week };
    const answer = (
      /** @type {{revision: string}} */
      await this.hass.callWS(message)
    );
    return answer.revision;
  }
  /**
   * Make an exception a day's, or remove the day's exception (null): every user may.
   * @param {string} date ISO 8601
   * @param {ExceptionSent | null} exception
   * @returns {Promise<void>}
   */
  async setException(date, exception) {
    if (!this.hass) throw new Error("Weekheat: no Home Assistant yet");
    await this.hass.callWS({ type: "weekheat/exception/set", date, exception });
  }
  /**
   * Show the rooms in this order (administrators); it names every room once.
   * @param {string[]} roomIds
   * @returns {Promise<void>}
   */
  async setOrder(roomIds) {
    if (!this.hass) throw new Error("Weekheat: no Home Assistant yet");
    await this.hass.callWS({ type: "weekheat/rooms/order", room_ids: roomIds });
  }
};

// frontend/src/state/actions/control.js
var WRITE_DELAY = { drag: 300, step: 700 };
var HOLD_MS = 4e3;
function entityOf(ctx, setting) {
  if (setting.th) return setting.th;
  return findRoom(ctx.store.state, setting.room)?.entities.climate ?? null;
}
async function writePending(ctx) {
  ctx.timers.cancel("pending");
  const pending = ctx.store.state.pending;
  const entity = pending && entityOf(ctx, pending);
  if (!pending || !entity) return;
  const written = await attempt(ctx, () => ctx.gateway.setTemperature(entity, pending.value));
  const release = () => ctx.store.state.pending === pending && ctx.store.update({ pending: null });
  if (!written) release();
  else ctx.timers.later("hold", release, HOLD_MS);
}
function setTarget(ctx, setting, delay) {
  const { state } = ctx.store;
  const other = state.pending;
  if (other && (other.room !== setting.room || other.th !== setting.th)) writePending(ctx);
  ctx.store.update({ pending: { ...setting, value: snapped(state, setting.value) } });
  ctx.timers.later("pending", () => writePending(ctx), delay);
}
function stepTarget(ctx, control, steps) {
  const { state } = ctx.store;
  const room = findRoom(state, control.room);
  if (!room) return;
  const scale = scaleOf(state);
  const base = shownValue(state, room, control.th) ?? room.now.plan_c ?? scale.low;
  setTarget(ctx, { ...control, value: base + steps * scale.step }, WRITE_DELAY.step);
}
function dragTo(ctx, drag) {
  const shown = ctx.store.state.drag;
  if (shown?.value === drag.value && shown.room === drag.room && shown.th === drag.th) return;
  ctx.store.update({ drag });
}
function endDrag(ctx, cancelled) {
  const drag = ctx.store.state.drag;
  ctx.store.update({ drag: null });
  if (drag && !cancelled) setTarget(ctx, drag, WRITE_DELAY.drag);
}
function flush(ctx) {
  if (ctx.timers.running.has("pending")) writePending(ctx);
}

// frontend/src/state/actions/days.js
function formOf(ctx, date) {
  const day = ctx.store.state.snapshot?.days.find((each) => each.date === date);
  const exception = day?.exception;
  if (!exception) return { date, pick: "auto", note: "" };
  const named2 = exception.kind === "day_type" ? "type" : exception.kind;
  const pick = exception.name ? `${named2}:${exception.name}` : exception.kind;
  return { date, pick, note: exception.note ?? "" };
}
function toggleDay(ctx, date) {
  const open = ctx.store.state.ui.day;
  ctx.store.updateUi({ day: open?.date === date ? null : formOf(ctx, date) });
}
function editDay(ctx, change) {
  const open = ctx.store.state.ui.day;
  if (open) ctx.store.updateUi({ day: { ...open, ...change } });
}
var KINDS = { week: "week", holiday: "holiday", type: "day_type", plan: "plan" };
function exceptionOf({ pick, note }) {
  if (pick === "auto") return null;
  const at2 = pick.indexOf(":");
  const kind = KINDS[at2 < 0 ? pick : pick.slice(0, at2)] ?? "week";
  const named2 = at2 < 0 ? {} : { name: pick.slice(at2 + 1) };
  const said = note.trim() ? { note: note.trim() } : {};
  return { kind, ...named2, ...said };
}
async function saveDay(ctx) {
  const form = ctx.store.state.ui.day;
  if (!form || ctx.store.state.saving) return false;
  ctx.store.update({ saving: form.date });
  const saved = await attempt(ctx, () => ctx.gateway.setException(form.date, exceptionOf(form)));
  ctx.store.update({ saving: null });
  if (saved) ctx.store.updateUi({ day: null });
  return saved;
}

// frontend/src/domain/time.js
var DAY_MINUTES = 24 * 60;
function toMinute(text) {
  const match = /^(\d{2}):(\d{2})$/.exec(text);
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
}
function clockText(minute) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}
function minuteIn(moment, timeZone) {
  const options = { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone };
  return toMinute(new Intl.DateTimeFormat("en-GB", options).format(moment));
}

// frontend/src/domain/plans.js
var WEEK2 = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
function nameKey(name) {
  const folded = name.toLowerCase().replaceAll("\xDF", "ss").normalize("NFKD");
  return [...folded].filter((char) => /[\p{L}\p{N}]/u.test(char)).join("");
}
function periodProblems(periods, limits) {
  const starts = periods.map((period) => toMinute(period.start));
  const found = /* @__PURE__ */ new Set();
  if (!periods.length || starts[0] !== 0) found.add("first");
  if (starts.some((start, i7) => i7 > 0 && start <= starts[i7 - 1])) found.add("order");
  if (starts.some((start) => !(start >= 0 && start < DAY_MINUTES))) found.add("time");
  const outside = (value) => value == null || value < limits.min_c || value > limits.max_c;
  if (periods.some((period) => !period.off && outside(period.temperature)))
    found.add("temperature");
  return [...found];
}
function nameProblems(room) {
  const keys = room.plans.map((plan) => nameKey(plan.name));
  const found = [];
  if (!keys.every(Boolean)) found.push("no_name");
  if (keys.some((key, i7) => key && keys.indexOf(key) !== i7)) found.push("same_name");
  if (new Set(room.plans.map((plan) => plan.id)).size < room.plans.length) found.push("same_id");
  return found;
}
function weekProblems(room) {
  const ids = new Set(room.plans.map((plan) => plan.id));
  const byType = Object.values(room.day_types);
  const own = Object.entries(room.own_weekdays);
  const found = [];
  if (byType.some((id) => !ids.has(id)) || own.some(([day, id]) => !WEEK2.includes(day) || !ids.has(id)))
    found.push("week");
  if (!ids.has(room.holiday)) found.push("holiday");
  return found;
}
function emptyKeyword(room) {
  return room.plans.some((plan) => (plan.keywords ?? []).some((keyword) => !nameKey(keyword)));
}
function plansProblems(room, limits) {
  if (!room.plans.length) return ["no_plan"];
  const periods = room.plans.some((plan) => periodProblems(plan.periods, limits).length);
  return [
    ...nameProblems(room),
    ...weekProblems(room),
    ...periods ? ["periods"] : [],
    ...emptyKeyword(room) ? ["keyword"] : []
  ];
}
function planNames(rooms) {
  const names = rooms.flatMap((room) => room.plans.map((plan) => plan.name));
  return names.filter(
    (name, i7) => nameKey(name) && names.findIndex((other) => nameKey(other) === nameKey(name)) === i7
  );
}
function typeOf(week, day) {
  return week.weekdays[day] || (week.day_types[0]?.id ?? "");
}
function dayPlanOf(room, week, day) {
  const ids = new Set(room.plans.map((plan) => plan.id));
  const own = room.own_weekdays[day];
  if (own && ids.has(own)) return own;
  const byType = room.day_types[typeOf(week, day)];
  return byType && ids.has(byType) ? byType : room.plans[0]?.id;
}
function usesOf(room, week, id) {
  const types = week.day_types.filter((kind) => room.day_types[kind.id] === id);
  const days = WEEK2.filter((day) => room.own_weekdays[day] === id);
  return { types: types.map((kind) => kind.id), days, holiday: room.holiday === id };
}
function isInUse(room, week, id) {
  const uses = usesOf(room, week, id);
  return uses.types.length > 0 || uses.days.length > 0 || uses.holiday;
}
function samePlans(one, other) {
  return canonical(one) === canonical(other);
}
function sorted(record) {
  return Object.entries(record).sort(([a3], [b3]) => a3 < b3 ? -1 : 1);
}
function canonical(room) {
  const period = (each) => [
    each.start,
    each.off ? "off" : each.temperature
  ];
  const plans = room.plans.map((plan) => [
    plan.id,
    plan.name,
    plan.periods.map(period),
    plan.keywords ?? []
  ]);
  const week = [sorted(room.day_types), room.holiday, sorted(room.own_weekdays)];
  return JSON.stringify([plans, week]);
}

// frontend/src/domain/plan-edit.js
var NEW_PERIOD_C = 20;
function withPlan(room, id, change) {
  return { ...room, plans: room.plans.map((plan) => plan.id === id ? change(plan) : plan) };
}
function withPeriod(room, { plan, index }, change) {
  return withPlan(room, plan, (each) => ({
    ...each,
    periods: each.periods.map((period, i7) => i7 === index ? change(period) : period)
  }));
}
function stepped(period, steps, limits) {
  const value = (period.temperature ?? NEW_PERIOD_C) + steps * limits.step_c;
  const snapped2 = Math.round(value / limits.step_c) * limits.step_c;
  return { ...period, temperature: Math.min(limits.max_c, Math.max(limits.min_c, snapped2)) };
}
function switchedOff(period, off) {
  if (off) return { start: period.start, off: true };
  return { start: period.start, temperature: period.temperature ?? NEW_PERIOD_C };
}
function withNewPeriod(plan) {
  const last = plan.periods[plan.periods.length - 1];
  const after = last ? toMinute(last.start) : -60;
  const start = Math.min(DAY_MINUTES - 1, after + 60);
  if (start <= after) return plan;
  const temperature = last && !last.off ? last.temperature ?? NEW_PERIOD_C : NEW_PERIOD_C;
  return { ...plan, periods: [...plan.periods, { start: clockText(start), temperature }] };
}
function withoutPeriod(plan, index) {
  return { ...plan, periods: plan.periods.filter((_2, i7) => i7 !== index) };
}
function withNewPlan(room, plan) {
  const periods = plan.periods.map((period) => ({ ...period }));
  return { ...room, plans: [...room.plans, { ...plan, periods }] };
}
function withoutPlan(room, id) {
  return { ...room, plans: room.plans.filter((plan) => plan.id !== id) };
}
function withDayPlan(room, slot, id) {
  if (slot === "holiday") return { ...room, holiday: id };
  if (slot.startsWith("type:"))
    return { ...room, day_types: { ...room.day_types, [slot.slice(5)]: id } };
  const own = { ...room.own_weekdays, [slot]: id };
  if (!id) delete own[slot];
  return { ...room, own_weekdays: own };
}
function withKeyword(plan, { add, remove }) {
  const keywords = (plan.keywords ?? []).filter((keyword) => keyword !== remove);
  const wanted = add?.trim() ?? "";
  const known = keywords.some((keyword) => nameKey(keyword) === nameKey(wanted));
  return { ...plan, keywords: nameKey(wanted) && !known ? [...keywords, wanted] : keywords };
}
var BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function newPlanId(now, random) {
  const time = Array.from({ length: 10 }, (_2, i7) => BASE32[Math.floor(now / 32 ** (9 - i7)) % 32]);
  const rest = Array.from(random.slice(0, 16), (byte) => BASE32[byte % 32]);
  return [...time, ...rest].join("");
}

// frontend/src/domain/week.js
function weekProblems2(week) {
  if (!week.day_types.length) return ["no_type"];
  const keys = week.day_types.map((kind) => nameKey(kind.name));
  const ids = new Set(week.day_types.map((kind) => kind.id));
  const days = Object.keys(week.weekdays);
  const found = [];
  if (!keys.every(Boolean)) found.push("no_type_name");
  if (keys.some((key, i7) => key && keys.indexOf(key) !== i7)) found.push("same_type_name");
  if (ids.size < week.day_types.length) found.push("same_type_id");
  const complete = days.length === WEEK2.length && WEEK2.every((day) => days.includes(day));
  if (!complete || Object.values(week.weekdays).some((id) => !ids.has(id))) found.push("weekdays");
  return found;
}
function sameWeek(one, other) {
  const text = (week) => JSON.stringify([week.day_types, WEEK2.map((day) => week.weekdays[day] ?? null)]);
  return text(one) === text(other);
}
function daysOfType(week, id) {
  return WEEK2.filter((day) => week.weekdays[day] === id);
}
function withTypeName(week, id, name) {
  const day_types = week.day_types.map((kind) => kind.id === id ? { ...kind, name } : kind);
  return { ...week, day_types };
}
function withNewType(week, kind) {
  return { ...week, day_types: [...week.day_types, kind] };
}
function withoutType(week, id) {
  return { ...week, day_types: week.day_types.filter((kind) => kind.id !== id) };
}
function withWeekday(week, day, id) {
  return { ...week, weekdays: { ...week.weekdays, [day]: id } };
}

// frontend/src/state/actions/week.js
function weekOf(state) {
  return state.week?.week ?? state.snapshot?.week ?? null;
}
function edit(ctx, change) {
  const { state } = ctx.store;
  const saved = state.snapshot?.week;
  if (!saved) return;
  const draft = state.week && !state.week.savedAs ? state.week : null;
  const base = draft ?? { revision: state.snapshot?.week_revision ?? "", week: saved };
  ctx.store.update({ week: { revision: base.revision, week: change(base.week), savedAs: null } });
}
function toggleWeek(ctx) {
  const open = ctx.store.state.ui.editingWeek;
  if (open) ctx.store.update({ week: null });
  ctx.store.updateUi({ editingWeek: !open });
}
function editWeek(ctx, change) {
  if (change.rename) {
    const { id, name } = change.rename;
    edit(ctx, (week) => withTypeName(week, id, name));
  } else if (change.add != null) {
    const id = newPlanId(Date.now(), crypto.getRandomValues(new Uint8Array(16)));
    edit(ctx, (week) => withNewType(week, { id, name: change.add ?? "" }));
  } else if (change.remove) {
    const id = change.remove;
    edit(ctx, (week) => withoutType(week, id));
  } else if (change.day) {
    const { day, id } = change.day;
    edit(ctx, (week) => withWeekday(week, day, id));
  }
}
async function saveWeek(ctx) {
  const draft = ctx.store.state.week;
  if (!draft || draft.savedAs || ctx.store.state.saving) return false;
  ctx.store.update({ saving: "week" });
  let revision = "";
  const saved = await attempt(ctx, async () => {
    revision = await ctx.gateway.saveWeek(draft.revision, draft.week);
  });
  const week = saved ? { ...draft, savedAs: revision } : ctx.store.state.week;
  ctx.store.update({ saving: null, week });
  if (saved) ctx.store.updateUi({ editingWeek: false });
  return saved;
}

// frontend/src/state/actions/order.js
function toggleArranging(ctx) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ arranging: !ui.arranging, open: null });
}
function moved(ids, id, places) {
  const from = ids.indexOf(id);
  const to = from + places;
  if (from < 0 || to < 0 || to >= ids.length) return null;
  const rest = ids.filter((each) => each !== id);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
}
async function moveRoom(ctx, id, places) {
  const order = moved(
    roomsInOrder(ctx.store.state).map((room) => room.id),
    id,
    places
  );
  if (!order) return false;
  ctx.store.update({ order });
  const sent = await attempt(ctx, () => ctx.gateway.setOrder(order));
  if (!sent && ctx.store.state.order === order) ctx.store.update({ order: null });
  return sent;
}

// frontend/src/domain/chart-lines.js
var CHART_RANGE = { low: 10, high: 26 };
var EDIT_RANGE = { low: 5, high: 30 };
var MINUTE_STEP = 15;
var REACH = { mouse: 6, touch: 12 };
var HEIGHT = { off: 16, low: 28, high: 100 };
function barHeight(period, range) {
  if (period.off) return HEIGHT.off;
  const share = ((period.temperature ?? range.low) - range.low) / (range.high - range.low);
  return HEIGHT.low + (HEIGHT.high - HEIGHT.low) * Math.max(0, Math.min(1, share));
}
function topOf(period, spot) {
  return spot.height * (1 - barHeight(period, spot.range) / 100);
}
function tempAt(spot) {
  const height = (1 - spot.y / spot.height) * 100;
  const share = (height - HEIGHT.low) / (HEIGHT.high - HEIGHT.low);
  return spot.range.low + share * (spot.range.high - spot.range.low);
}
function minuteAt(spot) {
  return spot.x / spot.width * DAY_MINUTES;
}
function endOf(periods, index) {
  const next = periods[index + 1];
  return next ? toMinute(next.start) : DAY_MINUTES;
}
function linesNear(periods, index, spot) {
  const perMinute = spot.width / DAY_MINUTES;
  const left = toMinute(periods[index].start) * perMinute;
  const right = endOf(periods, index) * perMinute;
  const found = [];
  if (index > 0) found.push({ line: { kind: "start", index }, distance: Math.abs(spot.x - left) });
  if (!periods[index].off && spot.x >= left && spot.x <= right) {
    const distance = Math.abs(spot.y - topOf(periods[index], spot));
    found.push({ line: { kind: "temp", index }, distance });
  }
  return (
    /** @type {{line: Line, distance: number}[]} */
    found
  );
}
function lineAt(periods, spot, reach) {
  const near = periods.flatMap((_2, index) => linesNear(periods, index, spot)).filter((each) => each.distance <= reach).sort((a3, b3) => a3.distance - b3.distance);
  return near[0]?.line ?? null;
}
function movedStart(periods, index, minute) {
  const low = toMinute(periods[index - 1].start) + MINUTE_STEP;
  const high = endOf(periods, index) - MINUTE_STEP;
  if (low > high) return toMinute(periods[index].start);
  const snapped2 = Math.round(minute / MINUTE_STEP) * MINUTE_STEP;
  return Math.min(high, Math.max(low, snapped2));
}

// frontend/src/state/drafts.js
function plansOf(state, room) {
  return state.drafts[room.id]?.plans ?? room.plans;
}
function isDirty(state, room) {
  const draft = state.drafts[room.id];
  return Boolean(draft && !draft.savedAs && !samePlans(draft.plans, room.plans));
}
function problemsOf(state, room) {
  const limits = state.snapshot?.limits;
  if (!limits) return [];
  return plansProblems(plansOf(state, room), limits);
}
function limitsOf(state) {
  const { low, high, step, off } = scaleOf(state);
  return state.snapshot?.limits ?? { min_c: low, max_c: high, step_c: step, off_c: off };
}
function shownPlan(state, room) {
  const { plans } = plansOf(state, room);
  const chosen = plans.find((plan) => plan.id === state.ui.plan[room.id]);
  return chosen ?? plans.find((plan) => plan.name === room.now.plan_today) ?? plans[0];
}

// frontend/src/state/actions/plans.js
function edit2(ctx, id, change) {
  const { state } = ctx.store;
  const room = findRoom(state, id);
  if (!room) return;
  const draft = state.drafts[id];
  const base = draft && !draft.savedAs ? draft : { revision: room.revision, plans: room.plans };
  const changed = { revision: base.revision, plans: change(base.plans), savedAs: null };
  ctx.store.update({ drafts: { ...state.drafts, [id]: changed } });
}
function chooseTab(ctx, id, tab) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ tab: { ...ui.tab, [id]: tab }, period: null, adding: null });
}
function choosePlan(ctx, id, plan) {
  const { ui } = ctx.store.state;
  const changes = { period: null, renaming: null, adding: null, confirming: null };
  ctx.store.updateUi({ plan: { ...ui.plan, [id]: plan }, ...changes });
}
function togglePeriod(ctx, period) {
  const open = ctx.store.state.ui.period;
  const same = open?.room === period.room && open.plan === period.plan && open.index === period.index;
  ctx.store.updateUi({ period: same ? null : period });
}
function rename(ctx, plan) {
  ctx.store.updateUi({ renaming: plan });
}
function setDayPlan(ctx, id, { day, plan }) {
  edit2(ctx, id, (plans) => withDayPlan(plans, day, plan));
}
function changeKeyword(ctx, { room, plan }, change) {
  edit2(ctx, room, (plans) => withPlan(plans, plan, (each) => withKeyword(each, change)));
}
function toggleAdding(ctx, id, template) {
  const { adding } = ctx.store.state.ui;
  const open = adding?.room === id ? null : { room: id, name: "", template };
  ctx.store.updateUi({ adding: open, period: null, renaming: null });
}
function setAdding(ctx, change) {
  const { adding } = ctx.store.state.ui;
  if (adding) ctx.store.updateUi({ adding: { ...adding, ...change } });
}
function templatesOf(state, id) {
  const room = findRoom(state, id);
  const others = (state.snapshot?.rooms ?? []).filter((each) => each.id !== id);
  return [
    ...room ? plansOf(state, room).plans : [],
    ...others.flatMap((each) => each.plans.plans)
  ];
}
function addPlan(ctx) {
  const { state } = ctx.store;
  const { adding } = state.ui;
  const template = templatesOf(state, adding?.room ?? "").find(
    (plan2) => plan2.id === adding?.template
  );
  if (!adding || !adding.name.trim() || !template) return null;
  const id = newPlanId(Date.now(), crypto.getRandomValues(new Uint8Array(16)));
  const plan = { id, name: adding.name.trim(), periods: template.periods };
  edit2(ctx, adding.room, (plans) => withNewPlan(plans, plan));
  choosePlan(ctx, adding.room, id);
  return id;
}
function removePlan(ctx, id, plan) {
  const room = findRoom(ctx.store.state, id);
  const week = weekOf(ctx.store.state);
  if (!room || !week || isInUse(plansOf(ctx.store.state, room), week, plan)) return false;
  const asking = `delete:${plan}`;
  if (ctx.store.state.ui.confirming !== asking) {
    ctx.store.updateUi({ confirming: asking });
    return false;
  }
  edit2(ctx, id, (plans) => withoutPlan(plans, plan));
  ctx.store.updateUi({ confirming: null, plan: { ...ctx.store.state.ui.plan, [id]: "" } });
  return true;
}
function discard(ctx, id) {
  const drafts = { ...ctx.store.state.drafts };
  delete drafts[id];
  ctx.store.update({ drafts });
  ctx.store.updateUi({ period: null, renaming: null, confirming: null });
}
async function save(ctx, id) {
  const draft = ctx.store.state.drafts[id];
  if (!draft || ctx.store.state.saving) return false;
  ctx.store.update({ saving: id });
  let revision = "";
  const saved = await attempt(ctx, async () => {
    revision = await ctx.gateway.savePlans(id, draft.revision, draft.plans);
  });
  const drafts = ctx.store.state.drafts;
  const kept = saved ? { ...drafts, [id]: { ...draft, savedAs: revision } } : drafts;
  ctx.store.update({ saving: null, drafts: kept });
  if (saved) ctx.store.updateUi({ period: null, renaming: null });
  return saved;
}

// frontend/src/state/actions/periods.js
function stepPeriod(ctx, at2, steps) {
  const limits = limitsOf(ctx.store.state);
  edit2(ctx, at2.room, (plans) => withPeriod(plans, at2, (period) => stepped(period, steps, limits)));
}
function setStart(ctx, at2, minute) {
  const start = clockText(minute);
  edit2(ctx, at2.room, (plans) => withPeriod(plans, at2, (period) => ({ ...period, start })));
}
function setOff(ctx, at2, off) {
  edit2(ctx, at2.room, (plans) => withPeriod(plans, at2, (period) => switchedOff(period, off)));
}
function addPeriod(ctx, plan) {
  edit2(ctx, plan.room, (plans) => withPlan(plans, plan.plan, withNewPeriod));
  const shown = ctx.store.state.drafts[plan.room]?.plans.plans.find(
    (each) => each.id === plan.plan
  );
  const index = (shown?.periods.length ?? 1) - 1;
  ctx.store.updateUi({ period: { ...plan, index } });
}
function deletePeriod(ctx, at2) {
  edit2(ctx, at2.room, (plans) => withPlan(plans, at2.plan, (plan) => withoutPeriod(plan, at2.index)));
  ctx.store.updateUi({ period: null });
}
function setName(ctx, plan, name) {
  edit2(ctx, plan.room, (plans) => withPlan(plans, plan.plan, (each) => ({ ...each, name })));
}

// frontend/src/state/actions/lines.js
var HOLD_MS2 = 300;
var SLOP_PX = 8;
var HOLD = "line-hold";
function periodsOf(ctx, line) {
  const room = findRoom(ctx.store.state, line.room);
  if (!room) return [];
  const plan = plansOf(ctx.store.state, room).plans.find((each) => each.id === line.plan);
  return plan?.periods ?? [];
}
function hoverLine(ctx, line) {
  const shown = ctx.store.state.ui.line;
  if (shown && shown.grip !== "hover") return;
  if (!line && !shown) return;
  if (line && shown && sameLine(line, shown)) return;
  const grip = line ? { ...line, grip: (
    /** @type {const} */
    "hover"
  ), from: 0, x: 0, y: 0, offset: 0 } : null;
  ctx.store.updateUi({ line: grip });
}
function sameLine(a3, b3) {
  return a3.room === b3.room && a3.plan === b3.plan && a3.kind === b3.kind && a3.index === b3.index;
}
function pressLine(ctx, line, { spot, touch }) {
  const period = periodsOf(ctx, line)[line.index];
  if (!period) return;
  const start = line.kind === "start";
  const from = start ? toMinute(period.start) : period.temperature ?? 0;
  const at2 = start ? from / DAY_MINUTES * spot.width : topOf(period, spot);
  const offset = (start ? spot.x : spot.y) - at2;
  const grip = { ...line, grip: (
    /** @type {const} */
    "pressed"
  ), from, x: spot.x, y: spot.y };
  ctx.store.updateUi({ line: { ...grip, offset } });
  if (touch) ctx.timers.later(HOLD, () => holdLine(ctx), HOLD_MS2);
  else holdLine(ctx);
}
function holdLine(ctx) {
  const { line } = ctx.store.state.ui;
  if (line?.grip === "pressed") ctx.store.updateUi({ line: { ...line, grip: "held" } });
}
function moveLine(ctx, spot) {
  const { line } = ctx.store.state.ui;
  if (line?.grip === "pressed" && Math.hypot(spot.x - line.x, spot.y - line.y) > SLOP_PX)
    releaseLine(ctx, { revert: false });
  if (line?.grip !== "held") return;
  if (line.kind === "temp") {
    const to = tempAt({ ...spot, y: spot.y - line.offset });
    setTemperature(ctx, line, { from: to, steps: 0 });
    return;
  }
  const minute = minuteAt({ ...spot, x: spot.x - line.offset });
  setStart(ctx, line, movedStart(periodsOf(ctx, line), line.index, minute));
}
function setTemperature(ctx, line, { from, steps }) {
  const limits = limitsOf(ctx.store.state);
  const change = (period) => stepped({ ...period, temperature: from }, steps, limits);
  edit2(ctx, line.room, (plans) => withPeriod(plans, line, change));
}
function releaseLine(ctx, { revert }) {
  ctx.timers.cancel(HOLD);
  const { line } = ctx.store.state.ui;
  if (!line || line.grip === "hover") return;
  if (revert && line.grip === "held" && line.kind === "start") setStart(ctx, line, line.from);
  if (revert && line.grip === "held" && line.kind === "temp")
    setTemperature(ctx, line, { from: line.from, steps: 0 });
  ctx.store.updateUi({ line: null });
}
function keyLine(ctx, line, steps) {
  if (line.kind === "temp") {
    stepPeriod(ctx, line, steps);
    return;
  }
  const periods = periodsOf(ctx, line);
  if (line.index < 1 || !periods[line.index]) return;
  const start = toMinute(periods[line.index].start);
  setStart(ctx, line, movedStart(periods, line.index, start + steps * MINUTE_STEP));
}

// frontend/src/state/actions/index.js
var SETTINGS_PATH = "/config/integrations/integration/weekheat";
function chooseLayout(ctx, shell, layout) {
  ctx.store.updateUi({ layout });
  shell.rememberLayout?.(layout);
}
function bindActions(ctx, shell) {
  return {
    reload: shell.reload,
    openPage: (id) => shell.navigate(`/weekheat?room=${encodeURIComponent(id)}`),
    openSettings: () => shell.navigate(SETTINGS_PATH),
    chooseLayout: (layout) => chooseLayout(ctx, shell, layout),
    dismiss: () => dismiss(ctx),
    ...controlActions(ctx),
    ...planActions(ctx),
    ...periodActions(ctx),
    ...lineActions(ctx),
    ...dayActions(ctx)
  };
}
function lineActions(ctx) {
  return {
    hoverLine: (line) => hoverLine(ctx, line),
    pressLine: (line, press) => pressLine(ctx, line, press),
    moveLine: (to) => moveLine(ctx, to),
    releaseLine: (options) => releaseLine(ctx, options),
    keyLine: (line, steps) => keyLine(ctx, line, steps)
  };
}
function dayActions(ctx) {
  return {
    toggleDay: (date) => toggleDay(ctx, date),
    showDayPage: (page) => ctx.store.updateUi({ dayPage: page }),
    editDay: (change) => editDay(ctx, change),
    saveDay: () => void saveDay(ctx),
    toggleArranging: () => toggleArranging(ctx),
    moveRoom: (id, places) => void moveRoom(ctx, id, places),
    toggleWeek: () => toggleWeek(ctx),
    editWeek: (change) => editWeek(ctx, change),
    saveWeek: () => void saveWeek(ctx)
  };
}
function controlActions(ctx) {
  return {
    toggleRoom: (id) => toggleRoom(ctx, id),
    select: (room, th) => selectThermostat(ctx, room, th),
    step: (control, steps) => stepTarget(ctx, control, steps),
    setTo: (setting) => setTarget(ctx, setting, WRITE_DELAY.step),
    drag: (setting) => dragTo(ctx, setting),
    endDrag: (cancelled) => endDrag(ctx, cancelled),
    toggleHeating: (id) => void toggleHeating(ctx, id),
    toggleScheduled: (id) => void toggleScheduled(ctx, id),
    backToPlan: (id) => void backToPlan(ctx, id)
  };
}
function periodActions(ctx) {
  return {
    togglePeriod: (period) => togglePeriod(ctx, period),
    stepPeriod: (period, steps) => stepPeriod(ctx, period, steps),
    setStart: (period, minute) => setStart(ctx, period, minute),
    setOff: (period, off) => setOff(ctx, period, off),
    addPeriod: (plan) => addPeriod(ctx, plan),
    deletePeriod: (period) => deletePeriod(ctx, period)
  };
}
function planActions(ctx) {
  return {
    chooseTab: (id, tab) => chooseTab(ctx, id, tab),
    choosePlan: (id, plan) => choosePlan(ctx, id, plan),
    rename: (plan) => rename(ctx, plan),
    setName: (plan, name) => setName(ctx, plan, name),
    setDayPlan: (id, choice) => setDayPlan(ctx, id, choice),
    changeKeyword: (ref, change) => changeKeyword(ctx, ref, change),
    ...draftActions(ctx)
  };
}
function draftActions(ctx) {
  return {
    toggleAdding: (id, template) => toggleAdding(ctx, id, template),
    setAdding: (change) => setAdding(ctx, change),
    addPlan: () => void addPlan(ctx),
    removePlan: (id, plan) => void removePlan(ctx, id, plan),
    discard: (id) => discard(ctx, id),
    save: (id) => void save(ctx, id)
  };
}

// frontend/src/state/context.js
var Timers = class {
  /** No timers yet. */
  constructor() {
    this.running = /* @__PURE__ */ new Map();
  }
  /**
   * Run `action` after `delay` ms, instead of what was waiting under `name`.
   * @param {string} name
   * @param {() => void} action
   * @param {number} delay
   */
  later(name, action, delay) {
    this.cancel(name);
    this.running.set(name, setTimeout(action, delay));
  }
  /**
   * Cancel what waits under `name`.
   * @param {string} name
   */
  cancel(name) {
    clearTimeout(this.running.get(name));
    this.running.delete(name);
  }
  /** Cancel every timer (the page left). */
  cancelAll() {
    [...this.running.keys()].forEach((name) => this.cancel(name));
  }
};
function makeContext(store, gateway) {
  return { store, gateway, timers: new Timers() };
}

// frontend/src/state/store.js
function emptyUi() {
  const rooms = { open: null, tab: {}, selected: {}, plan: {}, period: null, renaming: null };
  const plans = { adding: null, line: null };
  const page = { day: null, dayPage: 0, arranging: false, editingWeek: false, confirming: null };
  return { ...rooms, ...plans, layout: "dial", ...page };
}
function emptyState() {
  return {
    snapshot: null,
    error: null,
    ui: emptyUi(),
    pending: null,
    drag: null,
    drafts: {},
    week: null,
    saving: null,
    order: null,
    message: null
  };
}
var Store = class {
  /** An empty state. */
  constructor() {
    this.state = emptyState();
    this.listeners = /* @__PURE__ */ new Set();
  }
  /**
   * Listen to changes.
   * @param {() => void} listener
   * @returns {() => void} what stops listening
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /**
   * Change the state and tell the listeners.
   * @param {Partial<State>} changes
   */
  update(changes) {
    this.state = { ...this.state, ...changes };
    this.listeners.forEach((listener) => listener());
  }
  /**
   * Change what the page shows.
   * @param {Partial<Ui>} changes
   */
  updateUi(changes) {
    this.update({ ui: { ...this.state.ui, ...changes } });
  }
  /**
   * A new snapshot: it replaces the last one and clears an error. A saved draft, a saved week and
   * a sent order go once the snapshot has them.
   * @param {Snapshot} snapshot
   */
  received(snapshot) {
    const revisions = new Map(snapshot.rooms.map((room) => [room.id, room.revision]));
    const kept = Object.entries(this.state.drafts).filter(
      ([room, draft]) => !draft.savedAs || revisions.get(room) !== draft.savedAs
    );
    const ids = snapshot.rooms.map((room) => room.id).join();
    const order = this.state.order?.join() === ids ? null : this.state.order;
    const { week } = this.state;
    const weekKept = week?.savedAs && week.savedAs === snapshot.week_revision ? null : week;
    const drafts = Object.fromEntries(kept);
    this.update({ snapshot, error: null, drafts, week: weekKept, order });
  }
  /**
   * The subscription failed or a snapshot did not fit; the last snapshot stays shown.
   * @param {unknown} error
   */
  failed(error) {
    this.update({ error });
  }
};

// frontend/src/state/live.js
var TICK_MS = 60 * 1e3;
var Live = class {
  /**
   * Nothing followed yet.
   * @param {import('./actions/index.js').Shell} shell what the actions ask of the element
   * @param {() => void} changed renders the element again
   */
  constructor(shell, changed) {
    this.store = new Store();
    this.gateway = new Gateway();
    this.context = makeContext(this.store, this.gateway);
    this.actions = bindActions(this.context, shell);
    this.changed = changed;
    this.subscription = null;
    this.timer = null;
    this.store.subscribe(changed);
  }
  /**
   * Use Home Assistant's newest object, and subscribe once there is one.
   * @param {import('../api/gateway.js').Hass} hass
   */
  start(hass) {
    this.gateway.use(hass);
    if (this.subscription) return;
    const failed = (error) => {
      console.warn("Weekheat:", error);
      this.store.failed(error);
    };
    this.subscription = this.gateway.subscribe((snapshot) => this.store.received(snapshot), failed);
    this.subscription.catch(failed);
    this.timer = setInterval(this.changed, TICK_MS);
  }
  /**
   * Write what waits, end the subscription and the timers.
   * @returns {Promise<void>}
   */
  async stop() {
    flush(this.context);
    this.context.timers.cancelAll();
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const subscription = this.subscription;
    this.subscription = null;
    if (subscription) await (await subscription)();
  }
};

// frontend/src/domain/format.js
function formatNumber(value, format) {
  const options = { maximumFractionDigits: 1, useGrouping: format.grouping };
  return Number(value).toLocaleString(format.numbers, options);
}
function formatTemp(value, format) {
  return value == null ? "\u2013" : `${formatNumber(value, format)} \xB0C`;
}
function formatClock(iso, format, timeZone) {
  const options = { hour: "2-digit", minute: "2-digit", hour12: format.hour12, timeZone };
  return new Intl.DateTimeFormat(format.language, options).format(new Date(iso));
}
function formatDayMonth(date, format) {
  const options = { day: "numeric", month: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat(format.language, options).format(/* @__PURE__ */ new Date(`${date}T12:00:00Z`));
}
function weekdayOf(date) {
  return (/* @__PURE__ */ new Date(`${date}T12:00:00Z`)).getUTCDay();
}
function dateIn(moment, timeZone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(moment);
}
function formatMinute(minute, format) {
  const options = { hour: "2-digit", minute: "2-digit", hour12: format.hour12, timeZone: "UTC" };
  return new Intl.DateTimeFormat(format.language, options).format(Date.UTC(2e3, 0, 1, 0, minute));
}
var COLD_C = 14;
var WARM_C = 24;
function tempColor(temperature) {
  const share = Math.max(0, Math.min(1, (temperature - COLD_C) / (WARM_C - COLD_C)));
  const hue = 210 - share * 195;
  return `hsl(${Math.round(hue)}, 70%, ${Math.round(55 - share * 5)}%)`;
}
function tempSpans(from, to) {
  const count = Math.ceil(to - from);
  const width = (to - from) / count;
  return [...Array(Math.max(0, count)).keys()].map((index) => {
    const low = from + index * width;
    return { from: low, to: low + width, color: tempColor(low + width / 2) };
  });
}

// frontend/src/domain/formatting.js
var NUMBER_LOCALES = {
  comma_decimal: ["en-US", "en"],
  decimal_comma: ["de", "es", "it"],
  space_comma: ["fr", "sv", "cs"],
  quote_decimal: ["de-CH"],
  none: ["en-US"]
};
var clocks = /* @__PURE__ */ new Map();
function localeHour12(locale) {
  const key = locale || "";
  if (!clocks.has(key)) {
    const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    clocks.set(key, cycle === "h11" || cycle === "h12");
  }
  return clocks.get(key);
}
function isHour12(timeFormat, language) {
  if (timeFormat === "12") return true;
  if (timeFormat === "24") return false;
  return localeHour12(timeFormat === "system" ? void 0 : language);
}
function formattingOf(locale, fallback) {
  const language = locale?.language || fallback;
  const format = locale?.number_format;
  const numbers = format === "system" ? void 0 : NUMBER_LOCALES[format ?? ""] || [language];
  const hour12 = isHour12(locale?.time_format, language);
  return { numbers, grouping: format !== "none", hour12, language };
}

// frontend/src/i18n/de.js
var de_default = {
  title: "Weekheat",
  rooms: "R\xE4ume",
  days: "Die n\xE4chsten Tage",
  today: "Heute",
  tomorrow: "Morgen",
  wd_short: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
  reason_holiday: "Feiertag",
  reason_exception: "Ausnahme",
  state_paused: "Zeitplan aus",
  state_exercise: "Ventilpflege",
  state_off: "Aus",
  state_window: "Fenster offen",
  state_warm_enough: "Warm genug",
  state_unreachable: "Nicht erreichbar",
  state_manual: "Von Hand ge\xE4ndert",
  state_plan: "Nach Plan",
  current: "Raum",
  setpoint: "Soll",
  plan_today: "Heute: {plan}",
  next_change: "Ab {time}: {temperature}",
  off: "Aus",
  loading: "Wird geladen \u2026",
  not_running: "Weekheat l\xE4uft nicht. Sieh unter Einstellungen \u2192 Ger\xE4te & Dienste nach.",
  no_rooms: "Noch keine R\xE4ume. F\xFCge einen unter Einstellungen \u2192 Ger\xE4te & Dienste \u2192 Weekheat hinzu.",
  outdated: "Weekheat wurde aktualisiert. Lade die Seite neu, um die neue Version zu verwenden.",
  reload: "Neu laden",
  failed: "Weekheat kann gerade nicht gelesen werden; das Gezeigte ist vielleicht nicht aktuell.",
  heating: "Heizt",
  line_start: "Zeitraum {number}: Beginn",
  line_temp: "Zeitraum {number}: Temperatur",
  colder: "K\xE4lter",
  warmer: "W\xE4rmer",
  plan: "Plan",
  all_thermostats: "Alle",
  pick_thermostat: "Thermostat, das der Regler stellt",
  to_plan: "Zur\xFCck zum Plan",
  heating_switch: "Heizung",
  schedule: "Zeitplan",
  take_over: "Weekheat \xFCbernimmt diesen Raum von weekheat-card und schaltet dessen Automation ab. Zum Best\xE4tigen noch einmal dr\xFCcken.",
  take_over_yes: "\xDCbernehmen?",
  action_failed: "Das hat nicht geklappt: {message}",
  dismiss: "OK",
  tab_control: "Steuerung",
  tab_plan: "Plan",
  tab_week: "Woche",
  wd_long: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
  used_on: "Verwendet am",
  not_used: "In der Woche nicht verwendet",
  in_use: "In Verwendung",
  add_plan: "Neuer Plan",
  add_period: "Zeitraum",
  rename: "Umbenennen",
  delete: "L\xF6schen",
  really_delete: "Wirklich l\xF6schen?",
  name: "Name",
  copy_from: "Kopie von",
  create: "Anlegen",
  from: "Ab",
  done: "Fertig",
  unsaved: "Noch nicht gespeichert",
  cancel: "Abbrechen",
  save: "Speichern",
  saving: "Speichert \u2026",
  problem_no_plan: "Ein Raum braucht mindestens einen Plan.",
  problem_no_name: "Jeder Plan braucht einen Namen.",
  problem_same_name: "Zwei Pl\xE4ne haben denselben Namen.",
  problem_same_id: "Zwei Pl\xE4ne haben dieselbe ID.",
  problem_periods: "Ein Zeitraum passt nicht: der erste beginnt um 00:00, die Zeiten steigen, Temperaturen von {min} bis {max} \xB0C.",
  error_plans_changed: "Die Pl\xE4ne wurden inzwischen anderswo gespeichert. Abbrechen zeigt sie, dann erneut bearbeiten.",
  error_plans_invalid: "Weekheat hat die Pl\xE4ne nicht gespeichert: sie passen nicht.",
  error_unknown_room: "Diesen Raum gibt es nicht mehr.",
  error_not_running: "Weekheat l\xE4uft nicht.",
  error_unauthorized: "Das d\xFCrfen nur Administratoren.",
  day_is: "Der Tag ist",
  note: "Notiz",
  error_no_calendar: "Es gibt keinen Ausnahmen-Kalender. Er wird unter Einstellungen \u2192 Ger\xE4te & Dienste \u2192 Weekheat \u2192 Konfigurieren eingestellt.",
  error_read_only: "In den Ausnahmen-Kalender kann nicht geschrieben werden. Unter Weekheat \u2192 Konfigurieren muss daf\xFCr ein lokaler Kalender gew\xE4hlt werden.",
  error_several_days: "Dieser Tag geh\xF6rt zu einer mehrt\xE4gigen Ausnahme; sie kann nur im Kalender ge\xE4ndert werden.",
  arrange: "Anordnen",
  move_up: "{room} nach oben",
  move_down: "{room} nach unten",
  error_invalid_order: "Die R\xE4ume haben sich inzwischen ge\xE4ndert; bitte noch einmal.",
  open_plans: "Pl\xE4ne und Woche",
  pick_room: "Im Karteneditor muss ein Raum gew\xE4hlt werden.",
  room_gone: "Diesen Raum gibt es nicht mehr. Im Karteneditor muss ein anderer gew\xE4hlt werden.",
  card_name: "Weekheat-Raum",
  card_description: "Ein Raum von Weekheat: Steuerung, Status und der Plan von heute.",
  card_room: "Raum",
  card_layout: "Darstellung",
  layout_dial: "Regler",
  layout_sliders: "Schieberegler",
  reason_keyword: "Stichwort",
  week_help: "Welchen Plan der Raum an jedem Tagtyp und an Feiertagen verwendet. Ausnahmen und Stichw\xF6rter aus dem Kalender gehen vor.",
  holidays: "Feiertage",
  own_weekdays: "Eigene Wochentage",
  own_help: "Ein Wochentag mit eigenem Plan verwendet ihn statt des Plans seines Tagtyps.",
  like_week: "Wie die Woche",
  like_holiday: "Wie ein Feiertag",
  like_type: "Wie ein {name}",
  no_exception: "Keine Ausnahme",
  exception_help: "Eine Ausnahme gilt nur f\xFCr diesen Tag und geht allem anderen vor.",
  why_exception: "Ausnahme",
  why_keyword: "Stichwort \u201E{keyword}\u201C",
  why_holiday: "Feiertag",
  why_own_weekday: "Eigener Plan des Wochentags",
  why_day_type: "Plan f\xFCr {type}",
  keywords_label: "Verwenden, wenn im Kalender steht:",
  add_keyword: "Stichwort",
  add: "Hinzuf\xFCgen",
  home_week: "Woche",
  home_week_help: "Welcher Wochentag welcher Tagtyp ist. Jeder Raum w\xE4hlt in seiner Woche den Plan f\xFCr jeden Tagtyp; ein neuer Tagtyp verwendet zuerst den Plan des ersten.",
  add_day_type: "Tagtyp",
  day_type_name: "Name des Tagtyps",
  no_weekday: "an keinem Wochentag",
  edit: "Bearbeiten",
  problem_week: "Die Woche nennt einen Plan, den es nicht mehr gibt.",
  problem_holiday: "Feiertage brauchen einen Plan.",
  problem_keyword: "Ein Stichwort ist leer.",
  problem_no_type: "Die Woche braucht mindestens einen Tagtyp.",
  problem_no_type_name: "Jeder Tagtyp braucht einen Namen.",
  problem_same_type_name: "Zwei Tagtypen haben denselben Namen.",
  problem_same_type_id: "Zwei Tagtypen haben dieselbe ID.",
  problem_weekdays: "Jeder Wochentag braucht einen Tagtyp.",
  error_week_changed: "Die Woche wurde inzwischen anderswo gespeichert. Abbrechen zeigt sie, dann erneut bearbeiten.",
  error_week_invalid: "Weekheat hat die Woche nicht gespeichert: sie passt nicht.",
  days_this_week: "Diese Woche",
  days_next_week: "N\xE4chste Woche",
  settings: "Einstellungen",
  settings_help: "Kalender, Feiertage, Ventilpflege und R\xE4ume werden in den Einstellungen der Integration eingestellt: unter \u201EKonfigurieren\u201C, R\xE4ume mit \u201ERaum hinzuf\xFCgen\u201C.",
  settings_open: "Einstellungen \xF6ffnen",
  exercise: "Ventilpflege",
  exercise_off: "Keine Ventilpflege",
  exceptions: "Ausnahmen",
  keywords: "Stichw\xF6rter",
  not_set: "nicht eingestellt",
  close: "Schlie\xDFen",
  exceptions_need_calendar: "F\xFCr Ausnahmen wird ein Kalender gebraucht, z. B. ein lokaler Kalender \u201EAusnahmen\u201C. Er wird in den Einstellungen der Integration unter \u201EKonfigurieren\u201C eingestellt.",
  exercise_every: "Jeden {day} um {time}",
  calendar: "Kalender",
  sensor: "Sensor",
  quoted: "\u201E{name}\u201C",
  on: "An",
  by_plan: "Nach Plan"
};

// frontend/src/i18n/en.js
var en_default = {
  title: "Weekheat",
  rooms: "Rooms",
  days: "The next days",
  today: "Today",
  tomorrow: "Tomorrow",
  wd_short: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  reason_holiday: "Public holiday",
  reason_exception: "Exception",
  state_paused: "Schedule off",
  state_exercise: "Valve exercise",
  state_off: "Off",
  state_window: "Window open",
  state_warm_enough: "Warm enough",
  state_unreachable: "Unreachable",
  state_manual: "Changed by hand",
  state_plan: "As planned",
  current: "Room",
  setpoint: "Setpoint",
  plan_today: "Today: {plan}",
  next_change: "From {time}: {temperature}",
  off: "Off",
  loading: "Loading \u2026",
  not_running: "Weekheat is not running. Check it under Settings \u2192 Devices & services.",
  no_rooms: "No rooms yet. Add one under Settings \u2192 Devices & services \u2192 Weekheat.",
  outdated: "Weekheat was updated. Reload the page to use the new version.",
  reload: "Reload",
  failed: "Weekheat cannot be read right now; what is shown may be out of date.",
  heating: "Heating",
  line_start: "Period {number}: start",
  line_temp: "Period {number}: temperature",
  colder: "Colder",
  warmer: "Warmer",
  plan: "Plan",
  all_thermostats: "All",
  pick_thermostat: "Thermostat the dial sets",
  to_plan: "Back to plan",
  heating_switch: "Heating",
  schedule: "Schedule",
  take_over: "Weekheat takes this room over from weekheat-card and switches its automation off. Press again to confirm.",
  take_over_yes: "Take over?",
  action_failed: "That did not work: {message}",
  dismiss: "OK",
  tab_control: "Control",
  tab_plan: "Plan",
  tab_week: "Week",
  wd_long: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  used_on: "Used on",
  not_used: "Not used in the week",
  in_use: "In use",
  add_plan: "New plan",
  add_period: "Period",
  rename: "Rename",
  delete: "Delete",
  really_delete: "Really delete?",
  name: "Name",
  copy_from: "Copy of",
  create: "Create",
  from: "From",
  done: "Done",
  unsaved: "Not saved yet",
  cancel: "Cancel",
  save: "Save",
  saving: "Saving \u2026",
  problem_no_plan: "A room needs at least one plan.",
  problem_no_name: "Every plan needs a name.",
  problem_same_name: "Two plans have the same name.",
  problem_same_id: "Two plans have the same id.",
  problem_periods: "A plan has a period that does not fit: the first starts at 00:00, the times increase, temperatures from {min} to {max} \xB0C.",
  error_plans_changed: "The plans were saved elsewhere meanwhile. Cancel to see them, then edit again.",
  error_plans_invalid: "Weekheat did not save the plans: they do not fit.",
  error_unknown_room: "This room no longer exists.",
  error_not_running: "Weekheat is not running.",
  error_unauthorized: "Only administrators can do that.",
  day_is: "The day is",
  note: "Note",
  error_no_calendar: "There is no exceptions calendar. Choose one under Settings \u2192 Devices & services \u2192 Weekheat \u2192 Configure.",
  error_read_only: "The exceptions calendar cannot be written. Choose a Local Calendar under Weekheat \u2192 Configure.",
  error_several_days: "This day is part of an exception over several days; change it in the calendar.",
  arrange: "Arrange",
  move_up: "Move {room} up",
  move_down: "Move {room} down",
  error_invalid_order: "The rooms changed meanwhile; try again.",
  open_plans: "Plans and week",
  pick_room: "Choose a room in the card editor.",
  room_gone: "This room no longer exists. Choose another in the card editor.",
  card_name: "Weekheat room",
  card_description: "A Weekheat room: its control, status and today\u2019s plan.",
  card_room: "Room",
  card_layout: "Layout",
  layout_dial: "Dial",
  layout_sliders: "Sliders",
  reason_keyword: "Keyword",
  week_help: "Which plan the room uses on each day type and on public holidays. Exceptions and keywords from the calendar come first.",
  holidays: "Public holidays",
  own_weekdays: "Own weekdays",
  own_help: "A weekday with its own plan uses it instead of its day type\u2019s plan.",
  like_week: "Like the week",
  like_holiday: "Like a holiday",
  like_type: "Like a {name}",
  no_exception: "No exception",
  exception_help: "An exception holds for this day only and comes before anything else.",
  why_exception: "Exception",
  why_keyword: "Keyword \u201C{keyword}\u201D",
  why_holiday: "Public holiday",
  why_own_weekday: "The weekday\u2019s own plan",
  why_day_type: "Plan for {type}",
  keywords_label: "Use when the calendar says:",
  add_keyword: "Keyword",
  add: "Add",
  home_week: "Week",
  home_week_help: "Which weekday is which day type. Each room picks its plan for each day type in its week; a new day type first uses the plan of the first one.",
  add_day_type: "Day type",
  day_type_name: "Day type name",
  no_weekday: "on no weekday",
  edit: "Edit",
  problem_week: "The week names a plan that no longer exists.",
  problem_holiday: "Public holidays need a plan.",
  problem_keyword: "A keyword is empty.",
  problem_no_type: "The week needs at least one day type.",
  problem_no_type_name: "Every day type needs a name.",
  problem_same_type_name: "Two day types have the same name.",
  problem_same_type_id: "Two day types have the same id.",
  problem_weekdays: "Every weekday needs a day type.",
  error_week_changed: "The week was saved elsewhere meanwhile. Cancel to see it, then edit again.",
  error_week_invalid: "Weekheat did not save the week: it does not fit.",
  days_this_week: "This week",
  days_next_week: "Next week",
  settings: "Settings",
  settings_help: "Calendars, holidays, the valve exercise and rooms are set in the integration's settings: under \u201CConfigure\u201D, rooms with \u201CAdd room\u201D.",
  settings_open: "Open settings",
  exercise: "Valve exercise",
  exercise_off: "No valve exercise",
  exceptions: "Exceptions",
  keywords: "Keywords",
  not_set: "not set",
  close: "Close",
  exceptions_need_calendar: "Exceptions need a calendar, for example a local calendar \u201CExceptions\u201D. It is set in the integration's settings under \u201CConfigure\u201D.",
  exercise_every: "Every {day} at {time}",
  calendar: "Calendar",
  sensor: "Sensor",
  quoted: "\u201C{name}\u201D",
  on: "On",
  by_plan: "By the plan"
};

// frontend/src/i18n/text.js
var TEXTS = { de: de_default, en: en_default };
function languageOf(hass) {
  const language = String(hass.locale?.language || hass.language || "en");
  return language.startsWith("de") ? "de" : "en";
}
function textsFor(lang) {
  return TEXTS[lang] || TEXTS.en;
}
function fill(text, values) {
  return text.replace(/\{(\w+)\}/g, (all, key) => key in values ? String(values[key]) : all);
}
function textOf(texts, key) {
  const found = (
    /** @type {Record<string, unknown>} */
    texts[key]
  );
  return typeof found === "string" ? found : key;
}

// frontend/src/version.js
var VERSION = "0.0.0";

// frontend/src/state/view-model.js
function viewModel({ state, hass, now }, actions) {
  const language = languageOf(hass);
  const timeZone = hass.config.time_zone;
  const version = state.snapshot?.version;
  return {
    state,
    text: textsFor(language),
    format: formattingOf(hass.locale, language),
    timeZone,
    today: dateIn(now, timeZone),
    minute: minuteIn(now, timeZone),
    outdated: version != null && version !== VERSION,
    actions
  };
}

// frontend/src/views/events.js
function onValue(use) {
  return (event) => use(
    /** @type {HTMLInputElement} */
    event.target.value
  );
}
function onChecked(use) {
  return (event) => use(
    /** @type {HTMLInputElement} */
    event.target.checked
  );
}
function keepingFocus(use) {
  return (event) => {
    const button = (
      /** @type {HTMLElement} */
      event.currentTarget
    );
    use();
    requestAnimationFrame(() => button.focus());
  };
}

// frontend/src/views/day-form.js
function choices(model) {
  const { text, state } = model;
  const rooms = (state.snapshot?.rooms ?? []).map((room) => room.plans);
  const types = (weekOf(state)?.day_types ?? []).map((kind) => kind.name);
  const fixed = [
    ["auto", text.no_exception],
    ["week", text.like_week],
    ["holiday", text.like_holiday]
  ];
  const like = types.map((name) => [`type:${name}`, fill(text.like_type, { name })]);
  const plans = planNames(rooms).map((name) => [`plan:${name}`, `${text.plan}: ${name}`]);
  return [...fixed, .../** @type {Array<[string, string]>} */
  [...like, ...plans]];
}
function pickButtons(model, form) {
  const button = ([value, label]) => {
    const on = form.pick === value;
    return b2`<button class="pick ${on ? "on" : ""}" aria-pressed=${on}
      @click=${() => model.actions.editDay({ pick: value })}>${label}</button>`;
  };
  return b2`<div class="picks" role="group" aria-label=${model.text.day_is}>
    ${choices(model).map(button)}</div>`;
}
function noteField(model, form) {
  if (form.pick === "auto") return A;
  const note = onValue((value) => model.actions.editDay({ note: value }));
  return b2`<label class="field">${model.text.note}
    <input type="text" .value=${form.note} @input=${note} /></label>`;
}
function roomPlans(model, day) {
  const { text, state } = model;
  const row = (room) => {
    const found = day.rooms.find((each) => each.room_id === room.id);
    if (!found) return A;
    const plan = room.plans.plans.find((each) => each.id === found.plan_id);
    const values = { keyword: found.keyword ?? "", type: day.label.day_type };
    const why = fill(textOf(text, `why_${found.reason}`), values);
    return b2`<li><span>${room.name}</span><span>${plan?.name ?? ""}</span>
      <span class="dim small">${why}</span></li>`;
  };
  return b2`<ul class="room-days">${roomsInOrder(state).map(row)}</ul>`;
}
function noCalendar(model) {
  const { text, actions, state } = model;
  const open = b2`<button class="btn flat" @click=${actions.openSettings}>
    ${text.settings_open}</button>`;
  return b2`<p class="dim small">${text.exceptions_need_calendar}</p>
    <div class="actions"><span class="grow"></span>${state.snapshot?.is_admin ? open : A}
      <button class="btn flat" @click=${() => actions.toggleDay(state.ui.day?.date ?? "")}>
        ${text.close}</button></div>`;
}
function exceptionForm(model, form) {
  const { text, actions, state } = model;
  const saving = state.saving === form.date;
  return b2`<p class="dim small">${text.exception_help}</p>
    ${pickButtons(model, form)}${noteField(model, form)}
    <div class="actions"><span class="grow"></span>
      <button class="btn flat" @click=${() => actions.toggleDay(form.date)}>${text.cancel}</button>
      <button class="btn" ?disabled=${saving} @click=${actions.saveDay}>
        ${saving ? text.saving : text.save}</button></div>`;
}
function dayForm(model, form, day) {
  const calendar = model.state.snapshot?.settings?.exceptions_calendar;
  return b2`<div class="panel">${roomPlans(model, day)}
    ${calendar ? exceptionForm(model, form) : noCalendar(model)}</div>`;
}

// frontend/src/views/days.js
var DAY_MS = 24 * 60 * 60 * 1e3;
function dayName(model, date) {
  const { text, today: today2 } = model;
  const tomorrow = new Date(Date.parse(`${today2}T12:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  if (date === today2) return text.today;
  if (date === tomorrow) return text.tomorrow;
  return text.wd_short[weekdayOf(date)];
}
function reasonOf(model, day) {
  const { reason, words } = day.label;
  if (reason === "normal") return "";
  return [textOf(model.text, `reason_${reason}`), words].filter(Boolean).join(" \xB7 ");
}
function dayRow(model, day) {
  const { format } = model;
  const reason = reasonOf(model, day);
  const exception = day.label.reason === "exception" ? "exception" : "";
  return b2`<span class="day-name">${dayName(model, day.date)}</span>
    <span class="dim">${formatDayMonth(day.date, format)}</span>
    <span class="day-type ${exception}">${day.label.day_type}</span>
    ${reason ? b2`<span class="dim day-reason">${reason}</span>` : A}`;
}
function dayView(model, day) {
  const form = model.state.ui.day;
  const open = form?.date === day.date;
  const special = day.label.reason !== "normal";
  return b2`<li class="day ${special ? "special" : ""}">
    <button class="day-button" aria-expanded=${open}
      @click=${() => model.actions.toggleDay(day.date)}>${dayRow(model, day)}</button>
    ${open && form ? dayForm(model, form, day) : A}
  </li>`;
}
function pager(model, { days, page, pages }) {
  const { text, actions, format } = model;
  if (pages < 2 || !days.length) return A;
  const span = [days[0], days[days.length - 1]].map((day) => formatDayMonth(day.date, format));
  return b2`<div class="pager">
    <button class="btn flat" ?disabled=${page === 0}
      @click=${() => actions.showDayPage(page - 1)}>‹ ${text.days_this_week}</button>
    <span class="dim small">${span.join(" \u2013 ")}</span>
    <button class="btn flat" ?disabled=${page >= pages - 1}
      @click=${() => actions.showDayPage(page + 1)}>${text.days_next_week} ›</button>
  </div>`;
}
function daysView(model) {
  const shown = dayPageOf(model.state);
  return b2`${pager(model, shown)}
    <ul class="days">${shown.days.map((day) => dayView(model, day))}</ul>`;
}

// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directive.js
var t3 = { ATTRIBUTE: 1, CHILD: 2, PROPERTY: 3, BOOLEAN_ATTRIBUTE: 4, EVENT: 5, ELEMENT: 6 };
var e4 = (t5) => (...e5) => ({ _$litDirective$: t5, values: e5 });
var i5 = class {
  constructor(t5) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t5, e5, i7) {
    this._$Ct = t5, this._$AM = e5, this._$Ci = i7;
  }
  _$AS(t5, e5) {
    return this.update(t5, e5);
  }
  update(t5, e5) {
    return this.render(...e5);
  }
};

// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directive-helpers.js
var { I: t4 } = j;
var i6 = (o5) => o5;
var s4 = () => document.createComment("");
var v2 = (o5, n4, e5) => {
  const l3 = o5._$AA.parentNode, d3 = void 0 === n4 ? o5._$AB : n4._$AA;
  if (void 0 === e5) {
    const i7 = l3.insertBefore(s4(), d3), n5 = l3.insertBefore(s4(), d3);
    e5 = new t4(i7, n5, o5, o5.options);
  } else {
    const t5 = e5._$AB.nextSibling, n5 = e5._$AM, c5 = n5 !== o5;
    if (c5) {
      let t6;
      e5._$AQ?.(o5), e5._$AM = o5, void 0 !== e5._$AP && (t6 = o5._$AU) !== n5._$AU && e5._$AP(t6);
    }
    if (t5 !== d3 || c5) {
      let o6 = e5._$AA;
      for (; o6 !== t5; ) {
        const t6 = i6(o6).nextSibling;
        i6(l3).insertBefore(o6, d3), o6 = t6;
      }
    }
  }
  return e5;
};
var u3 = (o5, t5, i7 = o5) => (o5._$AI(t5, i7), o5);
var m2 = {};
var p3 = (o5, t5 = m2) => o5._$AH = t5;
var M2 = (o5) => o5._$AH;
var h3 = (o5) => {
  o5._$AR(), o5._$AA.remove();
};

// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directives/repeat.js
var u4 = (e5, s5, t5) => {
  const r4 = /* @__PURE__ */ new Map();
  for (let l3 = s5; l3 <= t5; l3++) r4.set(e5[l3], l3);
  return r4;
};
var c4 = e4(class extends i5 {
  constructor(e5) {
    if (super(e5), e5.type !== t3.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(e5, s5, t5) {
    let r4;
    void 0 === t5 ? t5 = s5 : void 0 !== s5 && (r4 = s5);
    const l3 = [], o5 = [];
    let i7 = 0;
    for (const s6 of e5) l3[i7] = r4 ? r4(s6, i7) : i7, o5[i7] = t5(s6, i7), i7++;
    return { values: o5, keys: l3 };
  }
  render(e5, s5, t5) {
    return this.dt(e5, s5, t5).values;
  }
  update(s5, [t5, r4, c5]) {
    const d3 = M2(s5), { values: p4, keys: a3 } = this.dt(t5, r4, c5);
    if (!Array.isArray(d3)) return this.ut = a3, p4;
    const h4 = this.ut ??= [], v3 = [];
    let m3, y3, x2 = 0, j2 = d3.length - 1, k2 = 0, w2 = p4.length - 1;
    for (; x2 <= j2 && k2 <= w2; ) if (null === d3[x2]) x2++;
    else if (null === d3[j2]) j2--;
    else if (h4[x2] === a3[k2]) v3[k2] = u3(d3[x2], p4[k2]), x2++, k2++;
    else if (h4[j2] === a3[w2]) v3[w2] = u3(d3[j2], p4[w2]), j2--, w2--;
    else if (h4[x2] === a3[w2]) v3[w2] = u3(d3[x2], p4[w2]), v2(s5, v3[w2 + 1], d3[x2]), x2++, w2--;
    else if (h4[j2] === a3[k2]) v3[k2] = u3(d3[j2], p4[k2]), v2(s5, d3[x2], d3[j2]), j2--, k2++;
    else if (void 0 === m3 && (m3 = u4(a3, k2, w2), y3 = u4(h4, x2, j2)), m3.has(h4[x2])) if (m3.has(h4[j2])) {
      const e5 = y3.get(a3[k2]), t6 = void 0 !== e5 ? d3[e5] : null;
      if (null === t6) {
        const e6 = v2(s5, d3[x2]);
        u3(e6, p4[k2]), v3[k2] = e6;
      } else v3[k2] = u3(t6, p4[k2]), v2(s5, d3[x2], t6), d3[e5] = null;
      k2++;
    } else h3(d3[j2]), j2--;
    else h3(d3[x2]), x2++;
    for (; k2 <= w2; ) {
      const e5 = v2(s5, v3[w2 + 1]);
      u3(e5, p4[k2]), v3[k2++] = e5;
    }
    for (; x2 <= j2; ) {
      const e5 = d3[x2++];
      null !== e5 && h3(e5);
    }
    return this.ut = a3, p3(s5, v3), E;
  }
});

// frontend/src/views/arrange.js
function arrangeRow(model, room, { first, last }) {
  const { text, actions } = model;
  const button = (places, label) => {
    const stuck = places < 0 ? first : last;
    const move = keepingFocus(() => stuck || actions.moveRoom(room.id, places));
    return b2`<button class="round small" aria-label=${fill(label, { room: room.name })}
      aria-disabled=${stuck} @click=${move}>
      ${places < 0 ? "\u2191" : "\u2193"}</button>`;
  };
  return b2`<li class="room arrange-row"><span class="grow">${room.name}</span>
    ${button(-1, text.move_up)}${button(1, text.move_down)}</li>`;
}
function arrangeView(model, rooms) {
  const row = (room, index) => arrangeRow(model, room, { first: index === 0, last: index === rooms.length - 1 });
  return b2`<ul class="rooms">${c4(rooms, (room) => room.id, row)}</ul>`;
}

// frontend/src/views/save-bar.js
function problemsText(model, problems) {
  if (!problems.length) return A;
  const { text, state } = model;
  const limits = {
    min: state.snapshot?.limits.min_c ?? "",
    max: state.snapshot?.limits.max_c ?? ""
  };
  const texts = text;
  const words = problems.map((code) => {
    const own = texts[`problem_${code}`];
    return fill(typeof own === "string" ? own : code, limits);
  });
  return b2`<p class="error" role="alert">${words.join(" ")}</p>`;
}
function saveBar(model, room) {
  const { text, state, actions } = model;
  if (!isDirty(state, room)) return A;
  const problems = problemsOf(state, room);
  const saving = state.saving === room.id;
  return b2`${problemsText(model, problems)}
    <div class="save-bar"><span>${text.unsaved}</span><span class="grow"></span>
      <button class="btn flat" @click=${() => actions.discard(room.id)}>${text.cancel}</button>
      <button class="btn" ?disabled=${problems.length > 0 || saving}
        @click=${() => actions.save(room.id)}>${saving ? text.saving : text.save}</button>
    </div>`;
}

// frontend/src/views/week.js
var WEEK_INDEX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
function planSelect(model, room, { slot, label, selected, same }) {
  const { state, actions } = model;
  const change = onValue((plan) => actions.setDayPlan(room.id, { day: slot, plan }));
  const option = (id, name) => b2`<option value=${id} ?selected=${id === selected}>${name}</option>`;
  const plans = plansOf(state, room).plans.map((plan) => option(plan.id, plan.name));
  return b2`<select aria-label=${label} ?disabled=${!state.snapshot?.is_admin} @change=${change}>
    ${same == null ? A : option("", same)}${plans}</select>`;
}
function typeRows(model, room, week) {
  const plans = plansOf(model.state, room);
  const row = (slot) => b2`<label class="week-row">
    <span>${slot.label}</span>${planSelect(model, room, slot)}</label>`;
  const types = week.day_types.map(
    (kind) => row({
      slot: `type:${kind.id}`,
      label: kind.name,
      selected: plans.day_types[kind.id] ?? plans.plans[0]?.id ?? ""
    })
  );
  const holiday = { slot: "holiday", label: model.text.holidays, selected: plans.holiday };
  return b2`${types}${row(holiday)}`;
}
function ownDay(model, room, { day, week }) {
  const { text } = model;
  const plans = plansOf(model.state, room);
  const index = WEEK_INDEX[day] ?? 0;
  const byType = { ...plans, own_weekdays: {} };
  const planName = plans.plans.find((plan) => plan.id === dayPlanOf(byType, week, day))?.name;
  const same = `${text.like_week}: ${planName ?? ""}`;
  const selected = plans.own_weekdays[day] ?? "";
  const select = planSelect(model, room, { slot: day, label: text.wd_long[index], selected, same });
  return b2`<label class="week-day ${selected ? "own" : ""}">
    <span>${text.wd_short[index]}</span>${select}</label>`;
}
function weekView(model, room) {
  const { text } = model;
  const week = weekOf(model.state);
  if (!week) return A;
  return b2`<p class="dim small">${text.week_help}</p>
    <div class="week-types">${typeRows(model, room, week)}</div>
    <h3 class="small-head">${text.own_weekdays}</h3>
    <p class="dim small">${text.own_help}</p>
    <div class="week">${WEEK2.map((day) => ownDay(model, room, { day, week }))}</div>
    ${saveBar(model, room)}`;
}

// frontend/src/views/home-week.js
function short(model, day) {
  return model.text.wd_short[WEEK_INDEX[day] ?? 0];
}
function summary(model, week) {
  const line = (kind) => {
    const days = daysOfType(week, kind.id).map((day) => short(model, day));
    return b2`<li><span class="type-name">${kind.name}</span>
      <span class="dim">${days.length ? days.join(" ") : model.text.no_weekday}</span></li>`;
  };
  return b2`<ul class="home-week">${week.day_types.map(line)}</ul>`;
}
function typeRow(model, { week, kind }) {
  const { text, actions } = model;
  const rename2 = onValue((name) => actions.editWeek({ rename: { id: kind.id, name } }));
  const used = daysOfType(week, kind.id).length > 0;
  const remove = b2`<button class="link" @click=${() => actions.editWeek({ remove: kind.id })}>
    ${text.delete}</button>`;
  return b2`<div class="type-row"><input type="text" aria-label=${text.day_type_name}
      .value=${kind.name} @input=${rename2} />${used ? A : remove}</div>`;
}
function dayRow2(model, { week, day }) {
  const change = onValue((id) => model.actions.editWeek({ day: { day, id } }));
  const options = week.day_types.map(
    (kind) => b2`<option value=${kind.id} ?selected=${week.weekdays[day] === kind.id}>
        ${kind.name}</option>`
  );
  const label = model.text.wd_long[WEEK_INDEX[day] ?? 0];
  return b2`<label class="week-day"><span>${short(model, day)}</span>
    <select aria-label=${label} @change=${change}>${options}</select></label>`;
}
function problemsText2(model, problems) {
  if (!problems.length) return A;
  const words = problems.map((code) => textOf(model.text, `problem_${code}`));
  return b2`<p class="error" role="alert">${words.join(" ")}</p>`;
}
function editor(model, week) {
  const { text, actions } = model;
  const types = week.day_types.map((kind) => typeRow(model, { week, kind }));
  return b2`<div class="panel"><p class="dim small">${text.home_week_help}</p>${types}
      <button class="btn flat" @click=${() => actions.editWeek({ add: "" })}>
        + ${text.add_day_type}</button>
      <div class="week">${WEEK2.map((day) => dayRow2(model, { week, day }))}</div>
      ${saveRow(model, week)}
    </div>`;
}
function saveRow(model, week) {
  const { text, actions, state } = model;
  const problems = weekProblems2(week);
  const saved = state.snapshot?.week;
  const changed = saved ? !sameWeek(saved, week) : false;
  const saving = state.saving === "week";
  return b2`${problemsText2(model, problems)}
    <div class="actions"><span class="grow"></span>
      <button class="btn flat" @click=${actions.toggleWeek}>${text.cancel}</button>
      <button class="btn" ?disabled=${!changed || problems.length > 0 || saving}
        @click=${actions.saveWeek}>${saving ? text.saving : text.save}</button></div>`;
}
function homeWeekView(model) {
  const { text, state, actions } = model;
  const week = weekOf(state);
  if (!week) return A;
  const open = state.ui.editingWeek;
  const button = b2`<button class="link" aria-expanded=${open} @click=${actions.toggleWeek}>
    ${text.edit}</button>`;
  return b2`<section aria-labelledby="week">
    <div class="section-head"><h2 id="week">${text.home_week}</h2>
      ${state.snapshot?.is_admin && !open ? button : A}</div>
    ${open ? editor(model, week) : summary(model, week)}
  </section>`;
}

// frontend/src/views/pointer.js
var RING = { inside: 28, outside: 22 };
var KEY_STEPS = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
  PageUp: 4,
  PageDown: -4
};
function inDial(event) {
  const box = (
    /** @type {Element} */
    event.currentTarget.getBoundingClientRect()
  );
  const x2 = (event.clientX - box.left) / box.width * 200;
  return [x2, (event.clientY - box.top) / box.height * 200];
}
function onRing(x2, y3) {
  const distance = Math.hypot(x2 - DIAL.cx, y3 - DIAL.cy);
  return distance >= DIAL.radius - RING.inside && distance <= DIAL.radius + RING.outside;
}
function keyHandler(model, control, scale) {
  const ends = { Home: scale.low, End: scale.high };
  return (event) => {
    if (!(event.key in KEY_STEPS) && !(event.key in ends)) return;
    event.preventDefault();
    if (event.key in ends) model.actions.setTo({ ...control, value: ends[event.key] });
    else model.actions.step(control, KEY_STEPS[event.key]);
  };
}
function downHandler(model, control, scale) {
  return (event) => {
    const [x2, y3] = inDial(event);
    if (event.button > 0 || !onRing(x2, y3)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    model.actions.drag({ ...control, value: dialValue(x2, y3, scale) });
  };
}
function dialHandlers(model, control, scale) {
  const { actions } = model;
  const at2 = (event) => dialValue(...inDial(event), scale);
  const down = downHandler(model, control, scale);
  const move = (event) => model.state.drag && actions.drag({ ...control, value: at2(event) });
  const up = () => actions.endDrag(false);
  const cancel = () => actions.endDrag(true);
  return { down, move, up, cancel, key: keyHandler(model, control, scale) };
}
function onBar(event, scale) {
  const slider = (
    /** @type {Element} */
    event.currentTarget
  );
  const box = (
    /** @type {Element} */
    slider.querySelector(".slider-bar").getBoundingClientRect()
  );
  return sliderValue((event.clientX - box.left) / box.width, scale);
}
function sliderHandlers(model, control, scale) {
  const { actions } = model;
  const down = (event) => {
    const target = (
      /** @type {Element} */
      event.target
    );
    if (event.button > 0 || !target.closest(".slider-bar")) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    actions.drag({ ...control, value: onBar(event, scale) });
  };
  const move = (event) => model.state.drag && actions.drag({ ...control, value: onBar(event, scale) });
  const ends = { up: () => actions.endDrag(false), cancel: () => actions.endDrag(true) };
  return { down, move, ...ends, key: keyHandler(model, control, scale) };
}

// frontend/src/views/dial.js
function at(angle, radius) {
  return dialPoint(angle, radius).map((value) => value.toFixed(2));
}
function angleOf(model, value) {
  const { low, high } = scaleOf(model.state);
  return dialAngle(value, low, high);
}
var OVERLAP = 0.6;
function fill2(model, value) {
  const spans = tempSpans(scaleOf(model.state).low, value);
  if (!spans.length) return A;
  const [x2, y3] = at(DIAL.start, DIAL.radius);
  const stretch = (span) => {
    const to = Math.min(angleOf(model, span.to) + OVERLAP, angleOf(model, value));
    return w`<path d=${dialArc(angleOf(model, span.from), to)} class="dial-fill"
      style="stroke:${span.color}"/>`;
  };
  return w`<circle cx=${x2} cy=${y3} r="6" style="fill:${spans[0].color}"/>${spans.map(stretch)}`;
}
function fillAndHandle(model, value) {
  if (value == null) return A;
  const [x2, y3] = at(angleOf(model, value), DIAL.radius);
  if (value <= scaleOf(model.state).off)
    return w`<circle cx=${x2} cy=${y3} r="9" class="dial-handle off"/>`;
  return w`${fill2(model, value)}<circle cx=${x2} cy=${y3} r="9" class="dial-handle"
    style="stroke:${tempColor(value)}"/>`;
}
function marks(model, { current, plan }) {
  const tick = (angle) => {
    const [[x1, y1], [x2, y22]] = [at(angle, DIAL.radius - 9), at(angle, DIAL.radius + 9)];
    return w`<line x1=${x1} y1=${y1} x2=${x2} y2=${y22} class="dial-room"/>`;
  };
  const dot = (angle) => {
    const [x2, y3] = at(angle, DIAL.radius - 17);
    return w`<circle cx=${x2} cy=${y3} r="3" class="dial-plan"/>`;
  };
  return w`${current == null ? A : tick(angleOf(model, current))}
    ${plan == null ? A : dot(angleOf(model, plan))}`;
}
function valueText(model, { value, mixed }) {
  if (value == null) return mixed || "\u2013";
  return value <= scaleOf(model.state).off ? model.text.off : formatTemp(value, model.format);
}
function bigValue(model, shown) {
  const { value, mixed } = shown;
  if (value == null) {
    const [y3, look] = mixed ? [110, "mixed"] : [116, ""];
    return w`<text x="100" y=${y3} class="dial-value ${look}">${mixed || "\u2013"}</text>`;
  }
  if (value <= scaleOf(model.state).off)
    return w`<text x="100" y="112" class="dial-value off">${model.text.off}</text>`;
  const unit = w`<tspan class="dial-unit" dy="-17">°C</tspan>`;
  const number = formatNumber(value, model.format);
  return w`<text x="100" y="116" class="dial-value">${number}${unit}</text>`;
}
function middle(model, shown) {
  const { text, format } = model;
  const { word, look } = shown.status;
  const room = shown.current == null ? "" : `${text.current} ${formatTemp(shown.current, format)}`;
  const plan = shown.plan == null ? "" : `${text.plan} ${formatTemp(shown.plan, format)}`;
  return w`<text x="100" y="72" class="dial-status ${look}">${word}</text>
    ${bigValue(model, shown)}
    <text x="100" y="140" class="dial-small">${room}</text>
    <text x="100" y="156" class="dial-small">${plan}</text>`;
}
function dialSvg(model, shown) {
  const scale = scaleOf(model.state);
  const on = dialHandlers(model, shown.control, scale);
  const ring = w`<path d=${dialArc(DIAL.start, DIAL.start + DIAL.sweep)} class="dial-track"/>`;
  const live = shown.enabled ? on : null;
  return b2`<svg viewBox="0 0 200 200" tabindex=${shown.enabled ? 0 : -1} role="slider"
    aria-label=${shown.label} aria-disabled=${!shown.enabled}
    aria-valuemin=${scale.low} aria-valuemax=${scale.high}
    aria-valuenow=${shown.value ?? A} aria-valuetext=${valueText(model, shown)}
    @pointerdown=${live?.down} @pointermove=${live?.move} @pointerup=${live?.up}
    @pointercancel=${live?.cancel} @keydown=${live?.key}>
    ${ring}${fillAndHandle(model, shown.value)}${marks(model, shown)}${middle(model, shown)}
  </svg>`;
}
function dialView(model, shown) {
  const { text, actions } = model;
  const step = (steps) => () => actions.step(shown.control, steps);
  const disabled = !shown.enabled;
  return b2`<div class="dial-box ${disabled ? "disabled" : ""}">${dialSvg(model, shown)}
    <div class="dial-buttons">
      <button class="round" aria-label=${text.colder} ?disabled=${disabled} @click=${step(-1)}>
        −
      </button>
      <button class="round" aria-label=${text.warmer} ?disabled=${disabled} @click=${step(1)}>
        +
      </button>
    </div>
  </div>`;
}

// frontend/src/views/slider.js
function colourOf(model, kind, value) {
  const { low, off } = scaleOf(model.state);
  if (value <= off) return "";
  if (kind === "slider-knob") return `border-color:${tempColor(value)}`;
  if (kind !== "slider-fill") return "";
  const colours = tempSpans(low, value).map((span) => span.color);
  return `background:linear-gradient(to right, ${[colours[0], ...colours].join(", ")})`;
}
function mark(model, kind, value) {
  if (value == null) return A;
  const scale = scaleOf(model.state);
  const percent = sliderPercent(value, scale);
  const off = value <= scale.off && ["slider-fill", "slider-knob"].includes(kind) ? " off" : "";
  const place = kind === "slider-fill" ? `width:${percent}%` : `left:${percent}%`;
  const style = [place, colourOf(model, kind, value)].filter(Boolean).join(";");
  return b2`<div class="${kind}${off}" style=${style}></div>`;
}
function sliderTop(model, shown, framed) {
  const { text, format } = model;
  const name = framed ? b2`<div class="slider-name">${shown.label}</div>` : A;
  const room = shown.current == null ? "" : `${text.current} ${formatTemp(shown.current, format)}`;
  const plan = shown.plan == null ? "" : `${text.plan} ${formatTemp(shown.plan, format)}`;
  return b2`${name}<div class="slider-top">
    <span class="slider-value">${valueText(model, shown)}</span>
    <span class="slider-status ${shown.status.look}">${shown.status.word}</span>
    <span class="grow"></span>
    <span class="dim small">${[room, plan].filter(Boolean).join(" \xB7 ")}</span>
  </div>`;
}
function stepButton(model, shown, steps) {
  const { text, actions } = model;
  return b2`<button class="round small" aria-label=${steps < 0 ? text.colder : text.warmer}
    ?disabled=${!shown.enabled} @click=${() => actions.step(shown.control, steps)}>
    ${steps < 0 ? "\u2212" : "+"}</button>`;
}
function sliderBar(model, shown) {
  const { low, high } = scaleOf(model.state);
  return b2`<div class="slider-row">${stepButton(model, shown, -1)}
      <div class="slider-bar"><div class="slider-track"></div>
        ${mark(model, "slider-fill", shown.value)}${mark(model, "slider-plan", shown.plan)}
        ${mark(model, "slider-room", shown.current)}${mark(model, "slider-knob", shown.value)}</div>
      ${stepButton(model, shown, 1)}</div>
    <div class="slider-scale"><span>${formatTemp(low, model.format)}</span>
      <span>${formatTemp(high, model.format)}</span></div>`;
}
var IDLE = { down: () => {
}, move: () => {
}, up: () => {
}, cancel: () => {
}, key: () => {
} };
function sliderView(model, shown, framed) {
  const scale = scaleOf(model.state);
  const on = shown.enabled ? sliderHandlers(model, shown.control, scale) : IDLE;
  const classes = ["slider", framed ? "framed" : "", shown.enabled ? "" : "disabled"].join(" ");
  return b2`<div class=${classes}
    tabindex=${shown.enabled ? 0 : -1} role="slider" aria-label=${shown.label}
    aria-disabled=${!shown.enabled} aria-valuemin=${scale.low} aria-valuemax=${scale.high}
    aria-valuenow=${shown.value ?? A} aria-valuetext=${valueText(model, shown)}
    @pointerdown=${on.down} @pointermove=${on.move} @pointerup=${on.up}
    @pointercancel=${on.cancel} @keydown=${on.key}>
    ${sliderTop(model, shown, framed)}${sliderBar(model, shown)}
  </div>`;
}

// frontend/src/views/status.js
var LOOKS = {
  paused: "dim",
  exercise: "window",
  off: "dim",
  window: "window",
  warm_enough: "ok",
  unreachable: "bad",
  manual: "manual",
  plan: "dim"
};
var ICONS = {
  paused: "mdi:calendar-remove",
  exercise: "mdi:pipe-valve",
  off: "mdi:fire-off",
  window: "mdi:window-open-variant",
  warm_enough: "mdi:thermometer-check",
  unreachable: "mdi:alert-circle",
  manual: "mdi:hand-back-right",
  plan: "mdi:calendar-clock"
};
function roomLook(model, status) {
  const { text } = model;
  if (!status) return { word: text.loading, look: "dim", icon: null };
  if (status.state === "plan" && status.is_heating)
    return { word: text.heating, look: "heat", icon: "mdi:fire" };
  const { state } = status;
  return { word: text[`state_${state}`], look: LOOKS[state], icon: ICONS[state] };
}
function statusIcon(model, status) {
  const { word, look, icon } = roomLook(model, status);
  if (!icon) return b2`<span class="state ${look}">${word}</span>`;
  return b2`<span class="state state-icon ${look}" role="img" aria-label=${word} title=${word}>
    <ha-icon .icon=${icon}></ha-icon></span>`;
}
function thermostatLook(model, status) {
  const { text } = model;
  if (!status.is_available) return { word: text.state_unreachable, look: "bad" };
  if (status.is_off) return { word: text.off, look: "dim" };
  if (status.is_manual) return { word: text.state_manual, look: "manual" };
  if (status.is_heating) return { word: text.heating, look: "heat" };
  return { word: "", look: "dim" };
}

// frontend/src/views/control.js
function roomShown(model, room) {
  const { state, format } = model;
  const status = room.now.status;
  const values = differingValues(state, room);
  return {
    control: { room: room.id, th: "" },
    label: room.name,
    value: values ? null : shownValue(state, room, ""),
    mixed: values ? `${values.map((value) => formatNumber(value, format)).join(" / ")} \xB0C` : "",
    current: status?.current_c ?? null,
    plan: status?.is_manual ? room.now.plan_c : null,
    status: roomLook(model, status),
    enabled: canSet(room, "")
  };
}
function thermostatShown(model, room, thermostat) {
  const own = thermostat.status;
  return {
    control: { room: room.id, th: own.entity_id },
    label: thermostat.name,
    value: shownValue(model.state, room, own.entity_id),
    current: own.current_c,
    plan: own.is_manual ? room.now.plan_c : null,
    status: thermostatLook(model, own),
    enabled: canSet(room, own.entity_id) && own.is_available
  };
}
function choiceButton(model, { room, selected }, each) {
  const th = each?.status.entity_id ?? "";
  const value = each?.status.setpoint_c;
  const look = each?.status.is_manual ? "manual" : "dim";
  const shown = value == null ? A : b2`<span class=${look}>${formatNumber(value, model.format)}°</span>`;
  const name = each?.name ?? model.text.all_thermostats;
  return b2`<button class=${th === selected ? "on" : ""} aria-pressed=${th === selected}
    title=${name} @click=${() => model.actions.select(room, th)}>
    <span class="name">${name}</span>${shown}</button>`;
}
function chooser(model, room, selected) {
  const at2 = { room: room.id, selected };
  const choice = (each) => choiceButton(model, at2, each);
  return b2`<div class="thermostats" role="group" aria-label=${model.text.pick_thermostat}>
    ${[null, ...room.now.thermostats].map(choice)}</div>`;
}
function thermostatList(model, room) {
  const { format } = model;
  return room.now.thermostats.map(({ name, status }) => {
    const look = thermostatLook(model, status);
    const setpoint = status.is_available ? formatTemp(status.setpoint_c, format) : look.word;
    return b2`<div class="thermostat"><span>${name}</span>
      <span class="dim">${formatTemp(status.current_c, format)} →
        <span class=${look.look}>${setpoint}</span></span></div>`;
  });
}
function tileButton({ kind, icon, name, state, on, press }) {
  return b2`<button class="tile ${kind} ${on ? "on" : ""}" aria-pressed=${on} @click=${press}>
    <span class="tile-icon"><ha-icon .icon=${icon}></ha-icon></span>
    <span class="tile-text"><span class="tile-name">${name}</span>
      <span class="tile-state">${state}</span></span></button>`;
}
function heatingTile(model, room) {
  const { text, actions } = model;
  const on = room.heating_on;
  const press = () => actions.toggleHeating(room.id);
  const state = on ? text.on : text.off;
  return tileButton({
    kind: "heat",
    icon: "mdi:fire",
    name: text.heating_switch,
    state,
    on,
    press
  });
}
function scheduleTile(model, room, asking) {
  const { text, actions } = model;
  const on = room.scheduled;
  const words = on ? text.by_plan : text.off;
  return tileButton({
    kind: "plan",
    icon: on ? "mdi:calendar-clock" : "mdi:calendar-remove",
    name: text.schedule,
    state: asking ? text.take_over_yes : words,
    on,
    press: () => actions.toggleScheduled(room.id)
  });
}
function planValue(model, room) {
  const value = room.now.plan_c;
  if (value == null) return "";
  return value <= scaleOf(model.state).off ? model.text.off : formatTemp(value, model.format);
}
function backButton(model, room) {
  if (!room.now.status?.is_manual) return A;
  const value = planValue(model, room);
  return b2`<div class="back-row"><button class="back-chip"
      @click=${() => model.actions.backToPlan(room.id)}>
      <ha-icon .icon=${"mdi:restore"}></ha-icon>${model.text.to_plan}
      ${value ? b2`<span class="dim">· ${value}</span>` : A}</button></div>`;
}
function switches(model, room) {
  const { text, state } = model;
  const asking = state.ui.confirming === `schedule:${room.id}`;
  const question = asking ? b2`<p class="ask" role="alert">${text.take_over}</p>` : A;
  return b2`${backButton(model, room)}<div class="switches">
      ${heatingTile(model, room)}${scheduleTile(model, room, asking)}
    </div>
    ${question}`;
}
function dialLayout(model, room) {
  const several = room.now.thermostats.length > 1;
  const selected = selectedOf(model.state, room);
  const chosen = room.now.thermostats.find((each) => each.status.entity_id === selected);
  const dial = chosen ? thermostatShown(model, room, chosen) : roomShown(model, room);
  return b2`${several ? chooser(model, room, selected) : A}${dialView(model, dial)}
    ${several ? thermostatList(model, room) : A}`;
}
function slidersLayout(model, room) {
  const { thermostats } = room.now;
  const all = { ...roomShown(model, room), label: model.text.all_thermostats };
  if (thermostats.length < 2) return sliderView(model, roomShown(model, room), false);
  const own = (each) => sliderView(model, thermostatShown(model, room, each), true);
  return b2`${sliderView(model, all, true)}${thermostats.map(own)}`;
}
function controlView(model, room, layout = "dial") {
  const shown = layout === "sliders" ? slidersLayout(model, room) : dialLayout(model, room);
  return b2`<div class="control">${shown}${switches(model, room)}</div>`;
}

// frontend/src/views/chart-lines.js
var BUBBLE_EDGE = 6;
function shownLine(model, chart) {
  const { line } = model.state.ui;
  return line && line.room === chart.plan.room && line.plan === chart.plan.plan ? line : null;
}
function placeOf(chart, index) {
  const left = toMinute(chart.periods[index].start) / DAY_MINUTES * 100;
  return { left, right: endOf(chart.periods, index) / DAY_MINUTES * 100 };
}
function valueText2(model, chart, line) {
  const period = chart.periods[line.index];
  if (line.kind === "start") return formatMinute(toMinute(period.start), model.format);
  return formatTemp(period.temperature, model.format);
}
function valueRange(model, chart, line) {
  const period = chart.periods[line.index];
  if (line.kind === "start") return { now: toMinute(period.start), min: 0, max: DAY_MINUTES };
  const limits = limitsOf(model.state);
  return { now: period.temperature ?? limits.min_c, min: limits.min_c, max: limits.max_c };
}
function lookOf(shown, line) {
  if (!shown || shown.kind !== line.kind || shown.index !== line.index) return "";
  return shown.grip === "held" ? "held" : "hot";
}
function lineStyle(chart, line) {
  const { left, right } = placeOf(chart, line.index);
  if (line.kind === "start") return `left:${left}%`;
  const bottom = barHeight(chart.periods[line.index], EDIT_RANGE);
  return `left:${left}%;width:${right - left}%;bottom:${bottom}%`;
}
function keyHandler2(model, ref) {
  return (event) => {
    if (!(event.key in KEY_STEPS)) return;
    event.preventDefault();
    model.actions.keyLine(ref, KEY_STEPS[event.key]);
  };
}
function lineSlider(model, chart, line) {
  const { actions, text } = model;
  const ref = { ...chart.plan, ...line };
  const key = keyHandler2(model, ref);
  const words = line.kind === "start" ? text.line_start : text.line_temp;
  const look = lookOf(shownLine(model, chart), line);
  const { now, min, max } = valueRange(model, chart, line);
  return b2`<div class="chart-line ${line.kind} ${look}" style=${lineStyle(chart, line)}
    role="slider" tabindex="0" aria-label=${fill(words, { number: String(line.index + 1) })}
    aria-valuenow=${now} aria-valuemin=${min} aria-valuemax=${max}
    aria-valuetext=${valueText2(model, chart, line)} @keydown=${key}
    @focus=${() => actions.hoverLine(ref)} @blur=${() => actions.hoverLine(null)}></div>`;
}
function bubble(model, chart, line) {
  const { left, right } = placeOf(chart, line.index);
  const middle2 = line.kind === "start" ? left : (left + right) / 2;
  const across = Math.min(100 - BUBBLE_EDGE, Math.max(BUBBLE_EDGE, middle2));
  const bottom = line.kind === "start" ? 100 : barHeight(chart.periods[line.index], EDIT_RANGE);
  return b2`<div class="chart-bubble" style="left:${across}%;bottom:${bottom}%">
    ${valueText2(model, chart, line)}</div>`;
}
function chartLines(model, chart) {
  const lines = chart.periods.flatMap((period, index) => {
    const start = index > 0 ? [{ kind: (
      /** @type {const} */
      "start"
    ), index }] : [];
    return period.off ? start : [...start, { kind: (
      /** @type {const} */
      "temp"
    ), index }];
  });
  const shown = shownLine(model, chart);
  const valid = shown && chart.periods[shown.index] ? shown : null;
  return b2`<div class="chart-lines">
    ${lines.map((line) => lineSlider(model, chart, line))}
    ${valid ? bubble(model, chart, valid) : A}</div>`;
}
function cursorOf(model, chart) {
  return shownLine(model, chart)?.kind ?? "";
}

// frontend/src/views/chart-pointer.js
function spotOf(event) {
  const box = (
    /** @type {Element} */
    event.currentTarget.querySelector(".chart")
  );
  const { left, top, width, height } = (
    /** @type {Element} */
    box.getBoundingClientRect()
  );
  return { x: event.clientX - left, y: event.clientY - top, width, height, range: EDIT_RANGE };
}
function isGripped(model, chart) {
  const { line } = model.state.ui;
  return Boolean(line && line.grip !== "hover" && line.plan === chart.plan.plan);
}
function downHandler2(model, chart) {
  return (event) => {
    if (event.button > 0) return;
    const spot = spotOf(event);
    const touch = event.pointerType !== "mouse";
    const line = lineAt(chart.periods, spot, touch ? REACH.touch : REACH.mouse);
    if (!line) return;
    if (!touch) event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    model.actions.pressLine({ ...chart.plan, ...line }, { spot, touch });
  };
}
function moveHandler(model, chart) {
  return (event) => {
    const spot = spotOf(event);
    if (isGripped(model, chart)) {
      model.actions.moveLine(spot);
      return;
    }
    if (event.pointerType !== "mouse") return;
    const line = lineAt(chart.periods, spot, REACH.mouse);
    model.actions.hoverLine(line ? { ...chart.plan, ...line } : null);
  };
}
function stillWhileHeld(model) {
  return (event) => {
    if (model.state.ui.line?.grip === "held") event.preventDefault();
  };
}
function chartHandlers(model, chart) {
  const { actions, state } = model;
  const gripped = isGripped(model, chart);
  return {
    down: downHandler2(model, chart),
    move: moveHandler(model, chart),
    up: () => actions.releaseLine({ revert: false }),
    cancel: () => actions.releaseLine({ revert: true }),
    leave: () => state.ui.line?.grip === "hover" && actions.hoverLine(null),
    touchMove: { handleEvent: stillWhileHeld(model), passive: false },
    menu: (event) => gripped && event.preventDefault()
  };
}

// frontend/src/views/chart.js
function bar(model, chart, { period, width }) {
  const value = period.off ? model.text.off : formatNumber(period.temperature ?? 0, model.format);
  const color = period.off ? "" : `background:${tempColor(period.temperature ?? 0)}`;
  const range = chart.editable ? EDIT_RANGE : CHART_RANGE;
  const style = `height:${barHeight(period, range)}%;${color}`;
  return b2`<div class="chart-bar" style=${style}>${width > 6 ? value : ""}</div>`;
}
function periodName(model, period) {
  const what = period.off ? model.text.off : formatTemp(period.temperature, model.format);
  return `${formatMinute(toMinute(period.start), model.format)} ${what}`;
}
function segment(model, chart, index) {
  const period = chart.periods[index];
  const start = toMinute(period.start);
  const end = endOf(chart.periods, index);
  const width = (end - start) / DAY_MINUTES * 100;
  const on = chart.selected === index ? "on" : "";
  const classes = `chart-segment ${period.off ? "off" : ""} ${on}`;
  const style = `left:${start / DAY_MINUTES * 100}%;width:${width}%`;
  const inside = bar(model, chart, { period, width });
  if (!chart.editable) return b2`<div class=${classes} style=${style}>${inside}</div>`;
  const edit3 = () => model.actions.togglePeriod({ ...chart.plan, index });
  return b2`<button class=${classes} style=${style} aria-label=${periodName(model, period)}
    @click=${edit3}>${inside}</button>`;
}
function bars(model, chart) {
  const now = chart.now == null ? A : b2`<div class="chart-now" style="left:${chart.now / DAY_MINUTES * 100}%"></div>`;
  return b2`<div class="chart" aria-hidden=${chart.editable ? "false" : "true"}>
    ${chart.periods.map((_2, i7) => segment(model, chart, i7))}${now}</div>`;
}
function editableChart(model, chart) {
  const on = chartHandlers(model, chart);
  return b2`<div class="chart-box editable ${cursorOf(model, chart)}"
    @pointerdown=${on.down} @pointermove=${on.move} @pointerup=${on.up}
    @pointercancel=${on.cancel} @pointerleave=${on.leave} @touchmove=${on.touchMove}
    @contextmenu=${on.menu}>${bars(model, chart)}${chartLines(model, chart)}</div>`;
}
function chartView(model, chart) {
  const ticks = [0, 6, 12, 18, 24].map((hour) => b2`<span>${hour}</span>`);
  const shown = chart.editable ? editableChart(model, chart) : b2`<div class="chart-box">${bars(model, chart)}</div>`;
  return b2`${shown}<div class="chart-ticks" aria-hidden="true">${ticks}</div>`;
}

// frontend/src/views/plan-form.js
function templateOptions(model, room, selected) {
  const { state } = model;
  const roomOf = (id) => state.snapshot?.rooms.find((each) => each.plans.plans.some((plan) => plan.id === id)) ?? room;
  return templatesOf(state, room.id).map((plan) => {
    const label = `${roomOf(plan.id).name}: ${plan.name}`;
    return b2`<option value=${plan.id} ?selected=${plan.id === selected}>${label}</option>`;
  });
}
function formButtons(model, room, name) {
  const { text, actions } = model;
  const close = () => actions.toggleAdding(room.id, "");
  return b2`<div class="actions"><span class="grow"></span>
    <button class="btn flat" @click=${close}>${text.cancel}</button>
    <button class="btn" ?disabled=${!name.trim()} @click=${actions.addPlan}>${text.create}</button>
  </div>`;
}
function addPlanForm(model, room) {
  const { text, actions, state } = model;
  const form = state.ui.adding ?? { name: "", template: "" };
  const name = onValue((value) => actions.setAdding({ name: value }));
  const template = onValue((value) => actions.setAdding({ template: value }));
  return b2`<div class="panel">
    <label class="field">${text.name}
      <input type="text" .value=${form.name} @input=${name} /></label>
    <label class="field">${text.copy_from}<select @change=${template}>
      ${templateOptions(model, room, form.template)}</select></label>
    ${formButtons(model, room, form.name)}
  </div>`;
}

// frontend/src/views/periods.js
function periodRow(model, list, index) {
  const period = list.periods[index];
  const what = period.off ? model.text.off : formatTemp(period.temperature, model.format);
  const inside = b2`<span>${formatMinute(toMinute(period.start), model.format)}</span>
    <span class="grow"></span><span>${what}</span>`;
  if (!list.editable) return b2`<div class="period-row">${inside}</div>`;
  const edit3 = () => model.actions.togglePeriod({ ...list.plan, index });
  return b2`<button class="period-row" aria-expanded="false" @click=${edit3}>${inside}</button>`;
}
function stepper(model, period, at2) {
  const { text, actions } = model;
  const step = (steps, word) => b2`<button
    class="round small" ?disabled=${Boolean(period.off)} aria-label=${word}
    @click=${() => actions.stepPeriod(at2, steps)}>${steps < 0 ? "\u2212" : "+"}</button>`;
  const value = period.off ? text.off : formatTemp(period.temperature, model.format);
  return b2`<div class="temperature-step">
    ${step(-1, text.colder)}<span>${value}</span>${step(1, text.warmer)}</div>`;
}
function startField(model, period, at2) {
  const change = onValue((value) => {
    const minute = toMinute(value);
    if (!Number.isNaN(minute)) model.actions.setStart(at2, minute);
  });
  return b2`<input type="time" step="60" aria-label=${model.text.from} .value=${period.start}
    ?disabled=${at2.index === 0} @change=${change} />`;
}
function periodEditor(model, list, index) {
  const { text, actions } = model;
  const period = list.periods[index];
  const at2 = { ...list.plan, index };
  const off = onChecked((checked) => actions.setOff(at2, checked));
  const remove = b2`<button class="link" @click=${() => actions.deletePeriod(at2)}>
    ${text.delete}</button>`;
  return b2`<div class="period-edit" role="group" aria-label=${periodName(model, period)}>
    ${startField(model, period, at2)}${stepper(model, period, at2)}
    <label class="check"><input type="checkbox" .checked=${Boolean(period.off)} @change=${off} />
      ${text.off}</label>
    ${index === 0 ? b2`<span></span>` : remove}
    <button class="link" aria-expanded="true" @click=${() => actions.togglePeriod(at2)}>
      ${text.done}</button></div>`;
}
function periodList(model, list) {
  const row = (_2, index) => list.editable && list.editing === index ? periodEditor(model, list, index) : periodRow(model, list, index);
  return b2`<div class="period-list">${list.periods.map(row)}</div>`;
}

// frontend/src/views/keywords.js
function chip(model, ref, { keyword, editable }) {
  const remove = () => model.actions.changeKeyword(ref, { remove: keyword });
  const button = b2`<button class="chip-remove" aria-label=${`${model.text.delete} ${keyword}`}
    @click=${remove}>×</button>`;
  return b2`<span class="chip">${keyword}${editable ? button : A}</span>`;
}
function addField(model, ref) {
  const { text } = model;
  const add = (input) => addFrom(model, ref, input);
  const key = (event) => {
    if (event.key === "Enter") add(
      /** @type {Element} */
      event.target
    );
  };
  const click = (event) => add(
    /** @type {Element} */
    event.currentTarget.previousElementSibling
  );
  return b2`<span class="keyword-add"><input type="text" aria-label=${text.add_keyword}
      placeholder=${text.add_keyword} @keydown=${key} /><button class="btn flat"
      @click=${click}>${text.add}</button></span>`;
}
function addFrom(model, ref, field) {
  const input = (
    /** @type {HTMLInputElement | null} */
    field
  );
  const typed = input?.value ?? "";
  if (!typed.trim() || !input) return;
  model.actions.changeKeyword(ref, { add: typed });
  input.value = "";
}
function keywordsView(model, { room, plan, editable }) {
  const keywords = plan.keywords ?? [];
  if (!keywords.length && !editable) return A;
  const ref = { room, plan: plan.id };
  const chips = keywords.map((keyword) => chip(model, ref, { keyword, editable }));
  return b2`<div class="keywords"><span class="dim small">${model.text.keywords_label}</span>
    <div class="chips">${chips}${editable ? addField(model, ref) : A}</div></div>`;
}

// frontend/src/views/plan.js
function planButtons(model, room, shown) {
  const { text, actions, state } = model;
  const adding = state.ui.adding?.room === room.id;
  const button = (plan) => {
    const on = plan.id === shown?.id && !adding;
    const today2 = plan.name === room.now.plan_today ? " \u2022" : "";
    return b2`<button class="pick ${on ? "on" : ""}" aria-pressed=${on}
      @click=${() => actions.choosePlan(room.id, plan.id)}>${plan.name}${today2}</button>`;
  };
  const toggle = () => actions.toggleAdding(room.id, shown?.id ?? "");
  const add = b2`<button class="pick ${adding ? "on" : ""}" aria-label=${text.add_plan}
    aria-expanded=${adding} @click=${toggle}>+</button>`;
  const plans = plansOf(state, room).plans.map(button);
  return b2`<div class="picks">${plans}${state.snapshot?.is_admin ? add : A}</div>`;
}
function usedOn(model, room, id) {
  const { text } = model;
  const week = weekOf(model.state);
  if (!week) return "";
  const { types, days, holiday } = usesOf(plansOf(model.state, room), week, id);
  const named2 = week.day_types.filter((kind) => types.includes(kind.id));
  const dayNames = days.map((day) => text.wd_short[WEEK_INDEX[day] ?? 0]).join(" ");
  const uses = [...named2.map((kind) => kind.name), dayNames, holiday ? text.holidays : ""];
  const found = uses.filter(Boolean);
  return found.length ? `${text.used_on}: ${found.join(" \xB7 ")}` : text.not_used;
}
function planActions2(model, room, plan) {
  const { text, actions, state } = model;
  const ref = { room: room.id, plan: plan.id };
  const renaming = state.ui.renaming === plan.id;
  const rename2 = b2`<button class="link" @click=${() => actions.rename(plan.id)}>
    ${text.rename}</button>`;
  return b2`<div class="actions">
      <button class="btn flat" @click=${() => actions.addPeriod(ref)}>+ ${text.add_period}</button>
      <span class="grow"></span>${renaming ? A : rename2}${deleteButton(model, room, plan)}
    </div>
    ${renaming ? nameField(model, ref, plan.name) : A}`;
}
function deleteButton(model, room, plan) {
  const { text, actions, state } = model;
  const week = weekOf(state);
  if (!week || isInUse(plansOf(state, room), week, plan.id))
    return b2`<span class="dim small">${text.in_use}</span>`;
  const asking = state.ui.confirming === `delete:${plan.id}`;
  return b2`<button class="link ${asking ? "asking" : ""}"
    @click=${() => actions.removePlan(room.id, plan.id)}>
    ${asking ? text.really_delete : text.delete}</button>`;
}
function nameField(model, ref, name) {
  const input = onValue((value) => model.actions.setName(ref, value));
  return b2`<label class="field">${model.text.name}
    <input type="text" .value=${name} @input=${input} /></label>`;
}
function planDetail(model, room, plan) {
  const { state } = model;
  const editable = Boolean(state.snapshot?.is_admin);
  const ref = { room: room.id, plan: plan.id };
  const edit3 = state.ui.period;
  const editing = edit3?.room === room.id && edit3.plan === plan.id ? edit3.index : null;
  const now = plan.name === room.now.plan_today ? model.minute : null;
  const shown = { plan: ref, periods: plan.periods, editable };
  return b2`<p class="dim small">${usedOn(model, room, plan.id)}</p>
    ${chartView(model, { ...shown, now, selected: editing })}
    ${periodList(model, { ...shown, editing })}
    ${keywordsView(model, { room: room.id, plan, editable })}
    ${editable ? planActions2(model, room, plan) : A}`;
}
function planView(model, room) {
  const shown = shownPlan(model.state, room);
  const buttons = planButtons(model, room, shown);
  if (model.state.ui.adding?.room === room.id) return b2`${buttons}${addPlanForm(model, room)}`;
  const detail = shown ? planDetail(model, room, shown) : A;
  return b2`${buttons}${detail}${saveBar(model, room)}`;
}

// frontend/src/views/tabs.js
var TABS = ["control", "plan", "week"];
function tabButtons(model, room, shown) {
  const { text, actions } = model;
  const button = (tab) => b2`<button class=${tab === shown ? "on" : ""}
    aria-pressed=${tab === shown} @click=${() => actions.chooseTab(room.id, tab)}>
    ${text[`tab_${tab}`]}</button>`;
  return b2`<div class="tabs"><div class="tab-group" role="group" aria-label=${room.name}>
    ${TABS.map(button)}</div>${layoutButtons(model, shown)}</div>`;
}
function openedView(model, room) {
  const shown = model.state.ui.tab[room.id] ?? "control";
  const views = { control: pageControl, plan: planView, week: weekView };
  return b2`${tabButtons(model, room, shown)}${views[shown](model, room)}`;
}
var ICONS2 = {
  dial: w`<path d="M6 17a8 8 0 1 1 12 0" /><circle cx="17.5" cy="8" r="2" class="knob" />`,
  sliders: w`<path d="M3 12h18" /><circle cx="14" cy="12" r="3" class="knob" />`
};
function layoutButtons(model, shown) {
  const { text, actions, state } = model;
  if (shown !== "control") return A;
  const names = { dial: text.layout_dial, sliders: text.layout_sliders };
  const button = (layout) => {
    const on = state.ui.layout === layout;
    return b2`<button class=${on ? "on" : ""} aria-pressed=${on} aria-label=${names[layout]}
      title=${names[layout]} @click=${() => actions.chooseLayout(layout)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS2[layout]}</svg></button>`;
  };
  return b2`<div class="layout-switch" role="group" aria-label=${text.card_layout}>
    ${button("dial")}${button("sliders")}</div>`;
}
function pageControl(model, room) {
  return controlView(model, room, model.state.ui.layout);
}

// frontend/src/views/rooms.js
function nextChange(model, room) {
  const change = room.now.next_change;
  if (!change) return A;
  const { text, format } = model;
  const off = change.setpoint_c <= (model.state.snapshot?.limits.off_c ?? 0);
  const temperature = off ? text.off : formatTemp(change.setpoint_c, format);
  const time = formatClock(change.at, format, model.timeZone);
  return b2`<span class="dim">${fill(text.next_change, { time, temperature })}</span>`;
}
function statusLine(model, room) {
  const { text } = model;
  const plan = room.now.plan_today ? fill(text.plan_today, { plan: room.now.plan_today }) : "";
  return b2`${statusIcon(model, room.now.status)}
    ${plan ? b2`<span class="dim">${plan}</span>` : A}`;
}
function roomHead(model, room) {
  const { text, format } = model;
  const status = room.now.status;
  const setpoint = formatTemp(status?.setpoint_c, format);
  return b2`<div class="room-head">
    <h3>${room.name}</h3>
    <span class="temps">
      <span title=${text.current}>${formatTemp(status?.current_c, format)}</span>
      <span class="setpoint" title=${text.setpoint}>${setpoint}</span>
    </span>
  </div>`;
}
function roomView(model, room) {
  const open = model.state.ui.open === room.id;
  const control = `control-${room.id}`;
  return b2`<li class="room">
    <button class="room-button" aria-expanded=${open} aria-controls=${control}
      @click=${() => model.actions.toggleRoom(room.id)}>
      ${roomHead(model, room)}
      <div class="room-lines">${statusLine(model, room)} ${nextChange(model, room)}</div>
    </button>
    <div id=${control}>${open ? openedView(model, room) : A}</div>
  </li>`;
}
function roomsView(model, rooms) {
  if (!rooms.length) return b2`<p class="note">${model.text.no_rooms}</p>`;
  return b2`<ul class="rooms">${rooms.map((room) => roomView(model, room))}</ul>`;
}

// frontend/src/views/settings.js
function exerciseText(model, settings) {
  const { text } = model;
  const day = settings.exercise_weekday;
  if (!day) return text.exercise_off;
  const weekday = text.wd_long[WEEK_INDEX[day] ?? 0];
  return fill(text.exercise_every, { day: weekday, time: settings.exercise_time });
}
function named(model, kind, names) {
  const quoted = names.map((name) => fill(model.text.quoted, { name }));
  return quoted.length ? `${kind} ${quoted.join(", ")}` : "";
}
function sourcesText(model, sources) {
  const found = sources.map(
    ([kind, names]) => named(
      model,
      kind,
      /** @type {string[]} */
      names.filter(Boolean)
    )
  );
  return found.filter(Boolean).join(", ") || model.text.not_set;
}
function holidaysText(model, settings) {
  const { text } = model;
  return sourcesText(model, [
    [text.calendar, [settings.holiday_calendar]],
    [text.sensor, [settings.workday_sensor]]
  ]);
}
function summary2(model, settings) {
  const { text } = model;
  const lines = [
    [text.exercise, exerciseText(model, settings)],
    [text.exceptions, sourcesText(model, [[text.calendar, [settings.exceptions_calendar]]])],
    [text.holidays, holidaysText(model, settings)],
    [text.keywords, sourcesText(model, [[text.calendar, settings.keyword_calendars]])]
  ];
  return b2`<dl class="settings">
    ${lines.map(([name, value]) => b2`<dt>${name}</dt><dd>${value}</dd>`)}</dl>`;
}
function settingsView(model) {
  const { text, actions, state } = model;
  const settings = state.snapshot?.settings;
  if (!state.snapshot?.is_admin || !settings) return A;
  return b2`<section aria-labelledby="settings">
    <h2 id="settings">${text.settings}</h2>
    <p class="dim small">${text.settings_help}</p>
    ${summary2(model, settings)}
    <button class="btn" @click=${actions.openSettings}>${text.settings_open}</button>
  </section>`;
}

// frontend/src/views/page.js
function messageText(model, { code, words }) {
  const { text } = model;
  const own = code ? text[
    /** @type {keyof typeof text} */
    `error_${code}`
  ] : null;
  return typeof own === "string" ? own : fill(text.action_failed, { message: words });
}
function noticeView(model) {
  const { text } = model;
  if (model.outdated)
    return b2`<div class="notice" role="alert">
      ${text.outdated}
      <button class="btn" @click=${model.actions.reload}>${text.reload}</button>
    </div>`;
  if (model.state.error) return b2`<div class="notice" role="alert">${text.failed}</div>`;
  if (model.state.message)
    return b2`<div class="notice message" role="alert">
      <span>${messageText(model, model.state.message)}</span>
      <button class="btn" @click=${model.actions.dismiss}>${text.dismiss}</button>
    </div>`;
  return A;
}
function roomsHeading(model) {
  const { text, state, actions } = model;
  const { arranging } = state.ui;
  const can = state.snapshot?.is_admin && (state.snapshot?.rooms.length ?? 0) > 1;
  const button = b2`<button class="link" aria-pressed=${arranging}
    @click=${actions.toggleArranging}>${arranging ? text.done : text.arrange}</button>`;
  return b2`<div class="section-head"><h2 id="rooms">${text.rooms}</h2>
    ${can ? button : A}</div>`;
}
function roomsList(model) {
  const rooms = roomsInOrder(model.state);
  if (model.state.ui.arranging && rooms.length) return arrangeView(model, rooms);
  return roomsView(model, rooms);
}
function content(model) {
  const { snapshot } = model.state;
  const { text } = model;
  if (!snapshot) return b2`<p class="note">${text.loading}</p>`;
  if (!snapshot.running) return b2`<p class="note">${text.not_running}</p>`;
  return b2`${homeWeekView(model)}<section aria-labelledby="rooms">
      ${roomsHeading(model)}${roomsList(model)}
    </section>
    <section aria-labelledby="days">
      <h2 id="days">${text.days}</h2>
      ${daysView(model)}
    </section>
    ${settingsView(model)}`;
}
function pageView(model, menu) {
  return b2`<header>${menu}<h1>${model.text.title}</h1></header>
    <main>${noticeView(model)}${content(model)}</main>`;
}

// frontend/src/views/base-styles.js
var BASE_STYLES = i`
  :host {
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, Roboto, sans-serif);
    --wh-free: var(--success-color, #43a047);
    --wh-manual: var(--warning-color, #ffa000);
    --wh-bad: var(--error-color, #db4437);
    --wh-heat: var(--state-climate-heat-color, #ff8a50);
    --wh-off: var(--state-climate-off-color, #8a8a8a);
    --wh-cool: var(--state-climate-cool-color, #2b9af9);
  }
  h3 {
    font-size: 1rem;
    font-weight: 500;
    margin: 0;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .state.heat {
    color: var(--wh-heat);
  }
  .notice.message {
    background: color-mix(in srgb, var(--wh-bad) 18%, transparent);
  }
  .setpoint {
    color: var(--wh-heat);
    font-weight: 500;
  }
  .state.manual {
    color: var(--wh-manual);
  }
  .state.window {
    color: var(--wh-cool);
  }
  .state.ok {
    color: var(--wh-free);
  }
  .state.dim {
    color: var(--secondary-text-color);
  }
  .state-icon {
    display: inline-flex;
    align-items: center;
    --mdc-icon-size: 18px;
  }
  .state.bad {
    color: var(--wh-bad);
  }
  .dim,
  .note {
    color: var(--secondary-text-color);
  }
  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 12px 0;
    padding: 10px 14px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--wh-manual) 20%, transparent);
  }
  .btn {
    border: 0;
    border-radius: 16px;
    padding: 8px 14px;
    min-height: 36px;
    font: inherit;
    cursor: pointer;
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  :where(button):focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
`;

// frontend/src/views/chart-styles.js
var CHART_STYLES = i`
  .chart-box {
    position: relative;
  }
  .chart-box.editable {
    margin-top: 30px;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .chart-box.editable .chart {
    height: 160px;
  }
  .chart-box.start,
  .chart-box.start .chart-segment {
    cursor: ew-resize;
  }
  .chart-box.temp,
  .chart-box.temp .chart-segment {
    cursor: ns-resize;
  }
  .chart-lines {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .chart-line {
    position: absolute;
    outline: none;
  }
  .chart-line.start {
    top: 0;
    bottom: 0;
    width: 0;
  }
  .chart-line.temp {
    height: 0;
  }
  .chart-line.hot::after,
  .chart-line.held::after,
  .chart-line:focus-visible::after {
    content: '';
    position: absolute;
    background: var(--primary-text-color);
    border-radius: 2px;
  }
  .chart-line.start::after {
    top: 0;
    bottom: 0;
    left: -1px;
    width: 2px;
  }
  .chart-line.temp::after {
    left: 0;
    right: 0;
    top: -1px;
    height: 2px;
  }
  .chart-line.start.held::after {
    top: -4px;
    bottom: -4px;
    left: -2px;
    width: 4px;
  }
  .chart-line.temp.held::after {
    top: -2px;
    height: 4px;
  }
  .chart-line.held::after,
  .chart-line:focus-visible::after {
    box-shadow: 0 0 0 2px var(--card-background-color, #fff);
  }
  .chart-bubble {
    position: absolute;
    transform: translate(-50%, -8px);
    padding: 2px 8px;
    border-radius: 12px;
    background: var(--primary-text-color);
    color: var(--card-background-color, #fff);
    font-size: 0.8em;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
`;

// frontend/src/views/control-styles.js
var CONTROL_STYLES = i`
  .control {
    padding: 4px 0 6px;
  }
  .thermostats {
    display: flex;
    gap: 6px;
    margin: 10px 0 0;
  }
  .thermostats button {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 40px;
    border: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: inherit;
    font: inherit;
    border-radius: 20px;
    font-size: 0.92em;
    cursor: pointer;
    padding: 4px 6px;
  }
  .thermostats button.on {
    border: 2px solid var(--primary-color);
    font-weight: 500;
    background: color-mix(in srgb, var(--primary-color) 14%, transparent);
  }
  .thermostats .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .thermostats .name + span {
    flex: none;
  }
  .dial-box {
    position: relative;
    max-width: 280px;
    margin: 4px auto 0;
  }
  .dial-box svg {
    display: block;
    width: 100%;
    height: auto;
    touch-action: none;
    cursor: pointer;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .dial-box.disabled svg {
    cursor: default;
    opacity: 0.6;
  }
  .dial-box svg:focus-visible .dial-handle {
    stroke-width: 5;
  }
  .dial-buttons {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2%;
    display: flex;
    justify-content: space-between;
    padding: 0 4%;
    pointer-events: none;
  }
  .round {
    pointer-events: auto;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 1px solid var(--divider-color, #e0e0e0);
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
    font-size: 1.3em;
    cursor: pointer;
  }
  .round[disabled] {
    opacity: 0.35;
    cursor: default;
  }
  .dial-track {
    fill: none;
    stroke: var(--secondary-background-color, #e5e5e5);
    stroke-width: 12;
    stroke-linecap: round;
  }
  .dial-fill {
    fill: none;
    stroke: var(--wh-heat);
    stroke-width: 12;
  }
  .dial-handle {
    fill: var(--card-background-color, #fff);
    stroke: var(--wh-heat);
    stroke-width: 4;
  }
  .dial-fill.off,
  .dial-handle.off {
    stroke: var(--wh-off);
  }
  .dial-room {
    stroke: var(--primary-text-color);
    stroke-width: 3;
    stroke-linecap: round;
  }
  .dial-plan {
    fill: var(--wh-manual);
  }
  .dial-box text {
    text-anchor: middle;
    fill: var(--primary-text-color);
    font-family: inherit;
  }
  .dial-status {
    font-size: 11px;
  }
  .dial-box .dim,
  .dial-box .dial-small {
    fill: var(--secondary-text-color);
  }
  .dial-box .heat {
    fill: var(--wh-heat);
  }
  .dial-box .manual {
    fill: var(--wh-manual);
  }
  .dial-box .window {
    fill: var(--wh-cool);
  }
  .dial-box .ok {
    fill: var(--wh-free);
  }
  .dial-box .bad {
    fill: var(--wh-bad);
  }
  .dial-value {
    font-size: 46px;
    font-weight: 300;
  }
  .dial-value.off {
    font-size: 34px;
  }
  .dial-value.mixed {
    font-size: 30px;
  }
  .dial-unit {
    font-size: 15px;
  }
  .dial-small {
    font-size: 10.5px;
  }
  .thermostat {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.9em;
    padding: 1px 0;
  }
  .switches {
    display: flex;
    gap: 10px;
    margin-top: 16px;
  }
  .grow {
    flex: 1;
  }
  .tile {
    --wh-tile: var(--disabled-text-color, #8a8a8a);
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px 8px 8px;
    border-radius: 14px;
    border: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .tile.heat.on {
    --wh-tile: var(--wh-heat);
  }
  .tile.plan.on {
    --wh-tile: var(--primary-color);
  }
  .tile.on {
    background: color-mix(in srgb, var(--wh-tile) 10%, transparent);
    border-color: color-mix(in srgb, var(--wh-tile) 45%, transparent);
  }
  .tile:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .tile-icon {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--wh-tile);
    background: color-mix(in srgb, var(--wh-tile) 22%, transparent);
  }
  .tile-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .tile-name {
    font-weight: 500;
    font-size: 0.92em;
  }
  .tile-state {
    font-size: 0.8em;
    color: var(--secondary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .back-row {
    display: flex;
    justify-content: center;
    margin-top: 14px;
  }
  .back-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 14px 5px 10px;
    border-radius: 16px;
    border: 1px solid color-mix(in srgb, var(--wh-manual) 55%, transparent);
    background: color-mix(in srgb, var(--wh-manual) 12%, transparent);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.9em;
    cursor: pointer;
  }
  .back-chip ha-icon {
    --mdc-icon-size: 18px;
    color: var(--wh-manual);
  }
  .back-chip:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .ask {
    margin: 8px 0 0;
    color: var(--wh-bad);
    font-size: 0.92em;
  }
`;

// frontend/src/views/plan-styles.js
var PLAN_STYLES = i`
  .tabs,
  .picks {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 10px 0 6px;
  }
  .tabs {
    align-items: center;
  }
  .tab-group {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .layout-switch {
    display: flex;
    margin-left: auto;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 16px;
    overflow: hidden;
  }
  .tabs .layout-switch button {
    display: flex;
    border: none;
    border-radius: 0;
    padding: 5px 10px;
    color: var(--secondary-text-color);
  }
  .tabs .layout-switch button.on {
    color: var(--primary-color);
  }
  .layout-switch svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
  .layout-switch .knob {
    fill: currentColor;
  }
  .tabs button,
  .pick {
    border: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.9em;
    border-radius: 16px;
    padding: 6px 12px;
    min-height: 32px;
    cursor: pointer;
  }
  .tabs button.on,
  .pick.on {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 15%, transparent);
  }
  .chart {
    position: relative;
    height: 88px;
    border-radius: 8px;
    overflow: hidden;
    background: var(--secondary-background-color, #f0f0f0);
  }
  .chart-segment {
    position: absolute;
    top: 0;
    bottom: 0;
    display: flex;
    align-items: flex-end;
    box-sizing: border-box;
    border: 0;
    border-right: 1px solid var(--card-background-color, #fff);
    background: none;
    padding: 0;
  }
  button.chart-segment {
    cursor: pointer;
  }
  .chart-segment.on {
    box-shadow: inset 0 0 0 2px var(--primary-text-color);
  }
  .chart-bar {
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    font-size: 0.72em;
    color: #fff;
    padding-top: 3px;
    box-sizing: border-box;
    overflow: hidden;
  }
  .chart-segment.off .chart-bar {
    background: repeating-linear-gradient(
      135deg,
      var(--wh-off) 0 4px,
      color-mix(in srgb, var(--wh-off) 75%, #000) 4px 8px
    );
  }
  .chart-now {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--primary-text-color);
  }
  .chart-ticks {
    display: flex;
    justify-content: space-between;
    font-size: 0.68em;
    color: var(--secondary-text-color);
  }
  .period-list {
    margin-top: 6px;
  }
  .period-row {
    display: flex;
    width: 100%;
    padding: 9px 4px;
    border: 0;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
  }
  button.period-row {
    cursor: pointer;
  }
  .period-edit {
    display: grid;
    grid-template-columns: minmax(6.5em, 8em) auto auto auto auto;
    gap: 8px;
    align-items: center;
    padding: 6px 4px;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
    background: color-mix(in srgb, var(--primary-color) 6%, transparent);
  }
  .temperature-step {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .temperature-step span {
    min-width: 4em;
    text-align: center;
  }
  .round[aria-disabled='true'] {
    opacity: 0.35;
    cursor: default;
  }
  .round.small {
    width: 32px;
    height: 32px;
    font-size: 1.1em;
  }
  /* Two columns, one on a narrow screen; labels of one width, so the fields line up (round 24). */
  .week,
  .week-types {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(max(260px, calc(50% - 7px)), 1fr));
    gap: 6px 14px;
    margin: 8px 0;
  }
  .week-day,
  .week-row {
    display: grid;
    grid-template-columns: 6.2em minmax(0, 1fr);
    align-items: center;
    gap: 6px;
  }
  .week-day select,
  .week-row select {
    width: 100%;
    min-width: 0;
  }
  .week-day.own span {
    font-weight: 600;
    color: var(--primary-color);
  }
  .small-head {
    font-size: 0.95em;
    font-weight: 500;
    margin: 12px 0 2px;
  }
  .type-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 4px 0;
  }
  .type-row input,
  .keyword-add input {
    font: inherit;
    padding: 4px 8px;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 6px;
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
  }
  .keywords {
    margin: 10px 0 4px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    margin-top: 4px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    border-radius: 14px;
    padding: 3px 4px 3px 10px;
    background: color-mix(in srgb, var(--primary-color) 15%, transparent);
    font-size: 0.9em;
  }
  .chip-remove {
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    min-width: 24px;
    min-height: 24px;
    border-radius: 12px;
  }
  .keyword-add {
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }
  .keyword-add input {
    width: 10em;
  }
  .actions {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 8px;
    flex-wrap: wrap;
  }
  .panel {
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 8px;
    padding: 8px;
    margin: 8px 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 6px 0;
    font-size: 0.9em;
    color: var(--secondary-text-color);
  }
  .check {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.92em;
  }
  input,
  select {
    font: inherit;
    color: var(--primary-text-color);
    background: var(--card-background-color, #fff);
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 6px;
    padding: 4px 6px;
    min-height: 32px;
    min-width: 0;
    box-sizing: border-box;
  }
  input[type='checkbox'] {
    min-height: 0;
  }
  .link {
    border: 0;
    background: none;
    color: var(--primary-color);
    font: inherit;
    font-size: 0.9em;
    min-height: 32px;
    cursor: pointer;
  }
  .link.asking {
    color: var(--wh-bad);
    font-weight: 500;
  }
  .btn.flat {
    background: none;
    color: var(--primary-color);
  }
  .btn[disabled] {
    opacity: 0.45;
    cursor: default;
  }
  .error {
    color: var(--wh-bad);
    font-size: 0.88em;
    margin: 8px 0 0;
  }
  .small {
    font-size: 0.85em;
  }
  .save-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    padding: 6px 8px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--wh-manual) 14%, transparent);
    font-size: 0.9em;
  }
  @media (max-width: 480px) {
    .period-edit {
      grid-template-columns: 1fr auto;
    }
  }
`;

// frontend/src/views/slider-styles.js
var SLIDER_STYLES = i`
  .slider {
    margin: 10px 0 4px;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .slider.framed {
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 8px;
    padding: 8px 10px 4px;
  }
  .slider.disabled {
    opacity: 0.6;
  }
  .slider:focus-visible .slider-knob {
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary-color) 35%, transparent);
  }
  .slider-name {
    font-size: 0.9em;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .slider-top {
    display: flex;
    align-items: baseline;
    gap: 10px;
    flex-wrap: wrap;
  }
  .slider-value {
    font-size: 2.1em;
    font-weight: 300;
  }
  .slider-status {
    font-size: 0.9em;
    color: var(--secondary-text-color);
  }
  .slider-status.heat {
    color: var(--wh-heat);
  }
  .slider-status.manual {
    color: var(--wh-manual);
  }
  .slider-status.window {
    color: var(--wh-cool);
  }
  .slider-status.ok {
    color: var(--wh-free);
  }
  .slider-status.bad {
    color: var(--wh-bad);
  }
  .slider-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .slider-bar {
    position: relative;
    flex: 1;
    height: 36px;
    margin: 2px 12px 0;
    cursor: pointer;
    touch-action: pan-y;
  }
  .slider.disabled .slider-bar {
    cursor: default;
  }
  .slider-track,
  .slider-fill {
    position: absolute;
    left: 0;
    top: 14px;
    height: 8px;
    border-radius: 4px;
  }
  .slider-track {
    right: 0;
    background: var(--secondary-background-color, #e5e5e5);
  }
  .slider-fill {
    background: var(--wh-heat);
  }
  .slider-fill.off {
    background: var(--wh-off);
  }
  .slider-room {
    position: absolute;
    top: 7px;
    width: 3px;
    height: 22px;
    margin-left: -1.5px;
    border-radius: 2px;
    background: var(--primary-text-color);
  }
  .slider-plan {
    position: absolute;
    top: 27px;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    border-radius: 50%;
    background: var(--wh-manual);
  }
  .slider-knob {
    position: absolute;
    top: 6px;
    width: 24px;
    height: 24px;
    margin-left: -12px;
    border-radius: 50%;
    box-sizing: border-box;
    background: var(--card-background-color, #fff);
    border: 4px solid var(--wh-heat);
  }
  .slider-knob.off {
    border-color: var(--wh-off);
  }
  .slider-scale {
    display: flex;
    justify-content: space-between;
    font-size: 0.72em;
    color: var(--secondary-text-color);
    margin: 0 52px;
  }
`;

// frontend/src/views/styles.js
var PAGE_STYLES = i`
  :host {
    display: block;
    min-height: 100%;
    background: var(--primary-background-color);
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--header-height, 56px);
    padding: 0 16px;
    background: var(--app-header-background-color, var(--primary-color));
    color: var(--app-header-text-color, var(--text-primary-color, #fff));
  }
  h1 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 400;
  }
  main {
    max-width: 720px;
    margin: 0 auto;
    padding: 8px 16px 32px;
  }
  h2 {
    font-size: 1.05rem;
    font-weight: 500;
    margin: 20px 0 8px;
  }
  .rooms,
  .days,
  .home-week {
    background: var(--card-background-color, #fff);
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color, #e0e0e0);
  }
  .home-week {
    list-style: none;
    margin: 0;
    padding: 4px 16px;
  }
  .home-week li {
    display: flex;
    gap: 12px;
    padding: 6px 0;
  }
  .type-name {
    font-weight: 500;
    min-width: 8em;
  }
  .room-days {
    list-style: none;
    margin: 0 0 8px;
    padding: 0;
  }
  .room-days li {
    display: grid;
    grid-template-columns: 1fr 1fr 1.2fr;
    gap: 8px;
    padding: 3px 0;
    align-items: baseline;
  }
  .pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }
  dl.settings {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 4px 16px;
    margin: 8px 0 12px;
  }
  dl.settings dt {
    color: var(--secondary-text-color);
  }
  dl.settings dd {
    margin: 0;
  }
  .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .arrange-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .room-button {
    display: block;
    width: 100%;
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .room,
  .day {
    padding: 10px 14px;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
  }
  .room:last-child,
  .day:last-child {
    border-bottom: 0;
  }
  .room-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .temps {
    display: flex;
    gap: 12px;
  }
  .room-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 4px;
    font-size: 0.92em;
  }
  .day-button {
    width: 100%;
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    display: grid;
    grid-template-columns: 5.5em 4em 1fr;
    gap: 2px 8px;
    align-items: baseline;
  }
  .day-name {
    font-weight: 500;
  }
  .day.special .day-reason {
    color: var(--primary-color);
  }
  .day-type.exception::after {
    content: ' ✎';
    color: var(--wh-manual);
  }
  .day-reason {
    grid-column: 3;
    font-size: 0.9em;
  }
`;
var STYLES = [
  BASE_STYLES,
  PAGE_STYLES,
  CONTROL_STYLES,
  SLIDER_STYLES,
  PLAN_STYLES,
  CHART_STYLES
];

// frontend/src/api/navigate.js
function navigate(path) {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}

// frontend/src/api/remembered.js
var LAYOUT_KEY = "weekheat-layout";
function rememberedLayout(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(LAYOUT_KEY) === "sliders" ? "sliders" : "dial";
  } catch {
    return "dial";
  }
}
function rememberLayout(layout, storage = globalThis.localStorage) {
  try {
    storage?.setItem(LAYOUT_KEY, layout);
  } catch {
  }
}

// frontend/src/elements/panel.js
var WeekheatPanel = class extends i4 {
  static styles = STYLES;
  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    route: { attribute: false },
    panel: { attribute: false }
  };
  /** A page with nothing received yet; it renders again whenever its store changes. */
  constructor() {
    super();
    this.hass = void 0;
    this.narrow = false;
    this.route = void 0;
    this.panel = void 0;
    const shell = { reload: () => location.reload(), navigate, rememberLayout };
    this.live = new Live(shell, () => this.requestUpdate());
    this.live.store.updateUi({ layout: rememberedLayout() });
  }
  /**
   * Home Assistant's object changed: use it, and subscribe once there is one.
   * @param {Map<string, unknown>} changed
   */
  willUpdate(changed) {
    if (changed.has("hass")) this.start();
  }
  /** On the page: subscribe and tick; a room card's link opens its room's plans. */
  connectedCallback() {
    super.connectedCallback();
    const room = new URLSearchParams(location.search).get("room");
    if (room) showRoom(this.live.context, room, "plan");
    this.start();
  }
  /** Off the page: end the subscription and the timer. */
  disconnectedCallback() {
    super.disconnectedCallback();
    this.live.stop().catch((error) => console.warn("Weekheat:", error));
  }
  /** Subscribe once on the page and given Home Assistant. */
  start() {
    if (this.isConnected && this.hass) this.live.start(this.hass);
  }
  /**
   * The page.
   * @returns {unknown}
   */
  render() {
    if (!this.hass) return A;
    const sources = { state: this.live.store.state, hass: this.hass, now: /* @__PURE__ */ new Date() };
    const model = viewModel(sources, this.live.actions);
    const menu = this.narrow ? b2`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : A;
    return pageView(model, menu);
  }
};

// frontend/src/config.js
var LAYOUTS = ["dial", "sliders"];
function cardConfig(config) {
  if (!config || typeof config !== "object") throw new Error("Weekheat: the card needs options.");
  const settings = { type: "custom:weekheat-room-card", room: "", layout: "dial", ...config };
  if (typeof settings.room !== "string") throw new Error("Weekheat: room must be a room id.");
  if (!LAYOUTS.includes(
    /** @type {Layout} */
    settings.layout
  ))
    throw new Error('Weekheat: layout must be "dial" or "sliders".');
  return (
    /** @type {CardConfig} */
    settings
  );
}

// frontend/src/views/card.js
function cardHead(model, room) {
  const { text, format } = model;
  const plan = room.now.plan_today ? fill(text.plan_today, { plan: room.now.plan_today }) : "";
  return b2`<div class="card-head">
      <h2>${room.name}</h2>
      <span title=${text.current}>${formatTemp(room.now.status?.current_c, format)}</span>
    </div>
    <div class="room-lines">${statusIcon(model, room.now.status)}
      <span class="dim">${plan}</span></div>`;
}
function today(model, room) {
  const plan = room.plans.plans.find((each) => each.name === room.now.plan_today);
  const link = b2`<button class="link" @click=${() => model.actions.openPage(room.id)}>
    ${model.text.open_plans}</button>`;
  if (!plan) return b2`<div class="card-foot">${link}</div>`;
  const shown = { plan: { room: room.id, plan: plan.id }, periods: plan.periods };
  return b2`<div class="card-today">
      ${chartView(model, { ...shown, now: model.minute, selected: null, editable: false })}
    </div>
    <div class="card-foot">${link}</div>`;
}
function missing(model, config) {
  const { text, state } = model;
  if (!config.room) return text.pick_room;
  if (!state.snapshot) return text.loading;
  if (!state.snapshot.running) return text.not_running;
  return text.room_gone;
}
function cardView(model, config) {
  const room = config.room ? findRoom(model.state, config.room) : void 0;
  if (!room || !model.state.snapshot?.running)
    return b2`<p class="note">${missing(model, config)}</p>`;
  return b2`${noticeView(model)}${cardHead(model, room)}
    ${controlView(model, room, config.layout)}${today(model, room)}`;
}

// frontend/src/views/card-styles.js
var CARD_STYLES = i`
  :host {
    display: block;
  }
  ha-card {
    display: block;
    height: 100%;
  }
  .card {
    padding: 12px 16px 8px;
  }
  .card-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 500;
  }
  .room-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 2px;
    font-size: 0.92em;
  }
  .card-today {
    margin-top: 12px;
  }
  .card-foot {
    display: flex;
    justify-content: flex-end;
  }
  .field select {
    width: 100%;
  }
`;

// frontend/src/elements/room-card.js
function shownOf(hass) {
  return JSON.stringify([hass?.locale, hass?.language, hass?.config.time_zone]);
}
var WeekheatRoomCard = class extends i4 {
  static styles = [BASE_STYLES, CARD_STYLES, CONTROL_STYLES, PLAN_STYLES, SLIDER_STYLES];
  static properties = { config: { state: true } };
  /** A card without options or Home Assistant yet. */
  constructor() {
    super();
    this.config = cardConfig({});
    this.current = void 0;
    this.live = new Live({ reload: () => location.reload(), navigate }, () => this.requestUpdate());
  }
  /**
   * Home Assistant's object, given on every state change: used at once, but the card renders
   * again only when something it shows changed (F8: `set hass` stays cheap).
   * @param {Hass} hass
   */
  set hass(hass) {
    const changed = shownOf(hass) !== shownOf(this.current);
    this.current = hass;
    if (this.isConnected) this.live.start(hass);
    if (changed) this.requestUpdate();
  }
  /**
   * Home Assistant's object.
   * @returns {Hass | undefined}
   */
  get hass() {
    return this.current;
  }
  /**
   * The card's options; throws when they are invalid.
   * @param {Record<string, unknown>} config
   */
  setConfig(config) {
    this.config = cardConfig(config);
  }
  /** On the dashboard: subscribe. */
  connectedCallback() {
    super.connectedCallback();
    if (this.current) this.live.start(this.current);
  }
  /** Off the dashboard: end the subscription and the timers. */
  disconnectedCallback() {
    super.disconnectedCallback();
    this.live.stop().catch((error) => console.warn("Weekheat:", error));
  }
  /**
   * The card's height in rows of 50 px (masonry dashboards).
   * @returns {number}
   */
  getCardSize() {
    return this.config.layout === "sliders" ? 7 : 9;
  }
  /**
   * The card's size in a sections dashboard: half a section's width at least.
   * @returns {{columns: number, min_columns: number}}
   */
  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }
  /**
   * The card editor.
   * @returns {HTMLElement}
   */
  static getConfigElement() {
    return document.createElement("weekheat-room-card-editor");
  }
  /**
   * The options of a new card: the room is picked in the editor.
   * @returns {Record<string, string>}
   */
  static getStubConfig() {
    return { room: "", layout: "dial" };
  }
  /**
   * The card.
   * @returns {unknown}
   */
  render() {
    if (!this.current) return b2`<ha-card></ha-card>`;
    const sources = { state: this.live.store.state, hass: this.current, now: /* @__PURE__ */ new Date() };
    const model = viewModel(sources, this.live.actions);
    return b2`<ha-card><div class="card">${cardView(model, this.config)}</div></ha-card>`;
  }
};

// frontend/src/views/card-editor.js
function roomOptions(model, config) {
  const rooms = roomsInOrder(model.state);
  const none = config.room ? [] : [b2`<option value="" selected>${model.text.pick_room}</option>`];
  const option = (room) => b2`<option value=${room.id} ?selected=${room.id === config.room}>${room.name}</option>`;
  return [...none, ...rooms.map(option)];
}
function editorView(model, config, change) {
  const { text } = model;
  const names = { dial: text.layout_dial, sliders: text.layout_sliders };
  const layout = (each) => b2`<option value=${each} ?selected=${each === config.layout}>${names[each]}</option>`;
  return b2`<label class="field">${text.card_room}
      <select @change=${onValue((room) => change({ room }))}>${roomOptions(model, config)}</select>
    </label>
    <label class="field">${text.card_layout}
      <select @change=${onValue((value) => change({ layout: value }))}>
        ${LAYOUTS.map(layout)}</select>
    </label>`;
}

// frontend/src/elements/room-card-editor.js
var WeekheatRoomCardEditor = class extends i4 {
  static styles = [BASE_STYLES, CARD_STYLES, PLAN_STYLES];
  static properties = { hass: { attribute: false }, config: { state: true } };
  /** An editor without options yet. */
  constructor() {
    super();
    this.hass = void 0;
    this.config = cardConfig({});
    this.live = new Live({ reload: () => location.reload(), navigate }, () => this.requestUpdate());
  }
  /**
   * The options Home Assistant edits.
   * @param {Record<string, unknown>} config
   */
  setConfig(config) {
    this.config = cardConfig(config);
  }
  /**
   * Home Assistant's object changed: follow Weekheat's rooms once there is one.
   * @param {Map<string, unknown>} changed
   */
  willUpdate(changed) {
    if (changed.has("hass") && this.hass && this.isConnected) this.live.start(this.hass);
  }
  /** Off the dialog: end the subscription. */
  disconnectedCallback() {
    super.disconnectedCallback();
    this.live.stop().catch((error) => console.warn("Weekheat:", error));
  }
  /**
   * Report changed options to Home Assistant.
   * @param {Record<string, string>} change
   */
  change(change) {
    this.config = cardConfig({ ...this.config, ...change });
    const detail = { config: this.config };
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail, bubbles: true, composed: true })
    );
  }
  /**
   * The editor.
   * @returns {unknown}
   */
  render() {
    if (!this.hass) return b2``;
    const sources = { state: this.live.store.state, hass: this.hass, now: /* @__PURE__ */ new Date() };
    const model = viewModel(sources, this.live.actions);
    return editorView(model, this.config, (change) => this.change(change));
  }
};

// frontend/src/index.js
defineElement("weekheat-room-card", WeekheatRoomCard);
defineElement("weekheat-room-card-editor", WeekheatRoomCardEditor);
function pickerTexts() {
  return textsFor(languageOf({ language: document.documentElement.lang }));
}
if (defineElement("weekheat-panel", WeekheatPanel)) {
  const page = (
    /** @type {{customCards?: object[]}} */
    /** @type {unknown} */
    window
  );
  page.customCards = page.customCards || [];
  page.customCards.push({
    type: "weekheat-room-card",
    preview: true,
    get name() {
      return pickerTexts().card_name;
    },
    get description() {
      return pickerTexts().card_description;
    }
  });
  console.info(`%c WEEKHEAT %c ${VERSION} `, "background:#ff8a50;color:#fff", "");
}
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
lit-html/directive.js:
lit-html/directives/repeat.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive-helpers.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
