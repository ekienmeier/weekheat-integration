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
  constructor(t3, e4, o5) {
    if (this._$cssResult$ = true, o5 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t3, this.t = e4;
  }
  get styleSheet() {
    let t3 = this.o;
    const s4 = this.t;
    if (e && void 0 === t3) {
      const e4 = void 0 !== s4 && 1 === s4.length;
      e4 && (t3 = o.get(s4)), void 0 === t3 && ((this.o = t3 = new CSSStyleSheet()).replaceSync(this.cssText), e4 && o.set(s4, t3));
    }
    return t3;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t3) => new n("string" == typeof t3 ? t3 : t3 + "", void 0, s);
var i = (t3, ...e4) => {
  const o5 = 1 === t3.length ? t3[0] : e4.reduce((e5, s4, o6) => e5 + ((t4) => {
    if (true === t4._$cssResult$) return t4.cssText;
    if ("number" == typeof t4) return t4;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t4 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s4) + t3[o6 + 1], t3[0]);
  return new n(o5, t3, s);
};
var S = (s4, o5) => {
  if (e) s4.adoptedStyleSheets = o5.map((t3) => t3 instanceof CSSStyleSheet ? t3 : t3.styleSheet);
  else for (const e4 of o5) {
    const o6 = document.createElement("style"), n4 = t.litNonce;
    void 0 !== n4 && o6.setAttribute("nonce", n4), o6.textContent = e4.cssText, s4.appendChild(o6);
  }
};
var c = e ? (t3) => t3 : (t3) => t3 instanceof CSSStyleSheet ? ((t4) => {
  let e4 = "";
  for (const s4 of t4.cssRules) e4 += s4.cssText;
  return r(e4);
})(t3) : t3;

// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t3, s4) => t3;
var u = { toAttribute(t3, s4) {
  switch (s4) {
    case Boolean:
      t3 = t3 ? l : null;
      break;
    case Object:
    case Array:
      t3 = null == t3 ? t3 : JSON.stringify(t3);
  }
  return t3;
}, fromAttribute(t3, s4) {
  let i5 = t3;
  switch (s4) {
    case Boolean:
      i5 = null !== t3;
      break;
    case Number:
      i5 = null === t3 ? null : Number(t3);
      break;
    case Object:
    case Array:
      try {
        i5 = JSON.parse(t3);
      } catch (t4) {
        i5 = null;
      }
  }
  return i5;
} };
var f = (t3, s4) => !i2(t3, s4);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var y = class extends HTMLElement {
  static addInitializer(t3) {
    this._$Ei(), (this.l ??= []).push(t3);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t3, s4 = b) {
    if (s4.state && (s4.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t3) && ((s4 = Object.create(s4)).wrapped = true), this.elementProperties.set(t3, s4), !s4.noAccessor) {
      const i5 = /* @__PURE__ */ Symbol(), h3 = this.getPropertyDescriptor(t3, i5, s4);
      void 0 !== h3 && e2(this.prototype, t3, h3);
    }
  }
  static getPropertyDescriptor(t3, s4, i5) {
    const { get: e4, set: r4 } = h(this.prototype, t3) ?? { get() {
      return this[s4];
    }, set(t4) {
      this[s4] = t4;
    } };
    return { get: e4, set(s5) {
      const h3 = e4?.call(this);
      r4?.call(this, s5), this.requestUpdate(t3, h3, i5);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t3) {
    return this.elementProperties.get(t3) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t3 = n2(this);
    t3.finalize(), void 0 !== t3.l && (this.l = [...t3.l]), this.elementProperties = new Map(t3.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t4 = this.properties, s4 = [...r2(t4), ...o2(t4)];
      for (const i5 of s4) this.createProperty(i5, t4[i5]);
    }
    const t3 = this[Symbol.metadata];
    if (null !== t3) {
      const s4 = litPropertyMetadata.get(t3);
      if (void 0 !== s4) for (const [t4, i5] of s4) this.elementProperties.set(t4, i5);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t4, s4] of this.elementProperties) {
      const i5 = this._$Eu(t4, s4);
      void 0 !== i5 && this._$Eh.set(i5, t4);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s4) {
    const i5 = [];
    if (Array.isArray(s4)) {
      const e4 = new Set(s4.flat(1 / 0).reverse());
      for (const s5 of e4) i5.unshift(c(s5));
    } else void 0 !== s4 && i5.push(c(s4));
    return i5;
  }
  static _$Eu(t3, s4) {
    const i5 = s4.attribute;
    return false === i5 ? void 0 : "string" == typeof i5 ? i5 : "string" == typeof t3 ? t3.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t3) => this.enableUpdating = t3), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t3) => t3(this));
  }
  addController(t3) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t3), void 0 !== this.renderRoot && this.isConnected && t3.hostConnected?.();
  }
  removeController(t3) {
    this._$EO?.delete(t3);
  }
  _$E_() {
    const t3 = /* @__PURE__ */ new Map(), s4 = this.constructor.elementProperties;
    for (const i5 of s4.keys()) this.hasOwnProperty(i5) && (t3.set(i5, this[i5]), delete this[i5]);
    t3.size > 0 && (this._$Ep = t3);
  }
  createRenderRoot() {
    const t3 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t3, this.constructor.elementStyles), t3;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t3) => t3.hostConnected?.());
  }
  enableUpdating(t3) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t3) => t3.hostDisconnected?.());
  }
  attributeChangedCallback(t3, s4, i5) {
    this._$AK(t3, i5);
  }
  _$ET(t3, s4) {
    const i5 = this.constructor.elementProperties.get(t3), e4 = this.constructor._$Eu(t3, i5);
    if (void 0 !== e4 && true === i5.reflect) {
      const h3 = (void 0 !== i5.converter?.toAttribute ? i5.converter : u).toAttribute(s4, i5.type);
      this._$Em = t3, null == h3 ? this.removeAttribute(e4) : this.setAttribute(e4, h3), this._$Em = null;
    }
  }
  _$AK(t3, s4) {
    const i5 = this.constructor, e4 = i5._$Eh.get(t3);
    if (void 0 !== e4 && this._$Em !== e4) {
      const t4 = i5.getPropertyOptions(e4), h3 = "function" == typeof t4.converter ? { fromAttribute: t4.converter } : void 0 !== t4.converter?.fromAttribute ? t4.converter : u;
      this._$Em = e4;
      const r4 = h3.fromAttribute(s4, t4.type);
      this[e4] = r4 ?? this._$Ej?.get(e4) ?? r4, this._$Em = null;
    }
  }
  requestUpdate(t3, s4, i5, e4 = false, h3) {
    if (void 0 !== t3) {
      const r4 = this.constructor;
      if (false === e4 && (h3 = this[t3]), i5 ??= r4.getPropertyOptions(t3), !((i5.hasChanged ?? f)(h3, s4) || i5.useDefault && i5.reflect && h3 === this._$Ej?.get(t3) && !this.hasAttribute(r4._$Eu(t3, i5)))) return;
      this.C(t3, s4, i5);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t3, s4, { useDefault: i5, reflect: e4, wrapped: h3 }, r4) {
    i5 && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t3) && (this._$Ej.set(t3, r4 ?? s4 ?? this[t3]), true !== h3 || void 0 !== r4) || (this._$AL.has(t3) || (this.hasUpdated || i5 || (s4 = void 0), this._$AL.set(t3, s4)), true === e4 && this._$Em !== t3 && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t3));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t4) {
      Promise.reject(t4);
    }
    const t3 = this.scheduleUpdate();
    return null != t3 && await t3, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [t5, s5] of this._$Ep) this[t5] = s5;
        this._$Ep = void 0;
      }
      const t4 = this.constructor.elementProperties;
      if (t4.size > 0) for (const [s5, i5] of t4) {
        const { wrapped: t5 } = i5, e4 = this[s5];
        true !== t5 || this._$AL.has(s5) || void 0 === e4 || this.C(s5, void 0, i5, e4);
      }
    }
    let t3 = false;
    const s4 = this._$AL;
    try {
      t3 = this.shouldUpdate(s4), t3 ? (this.willUpdate(s4), this._$EO?.forEach((t4) => t4.hostUpdate?.()), this.update(s4)) : this._$EM();
    } catch (s5) {
      throw t3 = false, this._$EM(), s5;
    }
    t3 && this._$AE(s4);
  }
  willUpdate(t3) {
  }
  _$AE(t3) {
    this._$EO?.forEach((t4) => t4.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t3)), this.updated(t3);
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
  shouldUpdate(t3) {
    return true;
  }
  update(t3) {
    this._$Eq &&= this._$Eq.forEach((t4) => this._$ET(t4, this[t4])), this._$EM();
  }
  updated(t3) {
  }
  firstUpdated(t3) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ??= []).push("2.1.2");

// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t3) => t3;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t3) => t3 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t3) => null === t3 || "object" != typeof t3 && "function" != typeof t3;
var u2 = Array.isArray;
var d2 = (t3) => u2(t3) || "function" == typeof t3?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t3) => (i5, ...s4) => ({ _$litType$: t3, strings: i5, values: s4 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = /* @__PURE__ */ Symbol.for("lit-noChange");
var A = /* @__PURE__ */ Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t3, i5) {
  if (!u2(t3) || !t3.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i5) : i5;
}
var N = (t3, i5) => {
  const s4 = t3.length - 1, e4 = [];
  let n4, l3 = 2 === i5 ? "<svg>" : 3 === i5 ? "<math>" : "", c4 = v;
  for (let i6 = 0; i6 < s4; i6++) {
    const s5 = t3[i6];
    let a3, u3, d3 = -1, f3 = 0;
    for (; f3 < s5.length && (c4.lastIndex = f3, u3 = c4.exec(s5), null !== u3); ) f3 = c4.lastIndex, c4 === v ? "!--" === u3[1] ? c4 = _ : void 0 !== u3[1] ? c4 = m : void 0 !== u3[2] ? (y2.test(u3[2]) && (n4 = RegExp("</" + u3[2], "g")), c4 = p2) : void 0 !== u3[3] && (c4 = p2) : c4 === p2 ? ">" === u3[0] ? (c4 = n4 ?? v, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? p2 : '"' === u3[3] ? $ : g) : c4 === $ || c4 === g ? c4 = p2 : c4 === _ || c4 === m ? c4 = v : (c4 = p2, n4 = void 0);
    const x2 = c4 === p2 && t3[i6 + 1].startsWith("/>") ? " " : "";
    l3 += c4 === v ? s5 + r3 : d3 >= 0 ? (e4.push(a3), s5.slice(0, d3) + h2 + s5.slice(d3) + o3 + x2) : s5 + o3 + (-2 === d3 ? i6 : x2);
  }
  return [V(t3, l3 + (t3[s4] || "<?>") + (2 === i5 ? "</svg>" : 3 === i5 ? "</math>" : "")), e4];
};
var S2 = class _S {
  constructor({ strings: t3, _$litType$: i5 }, e4) {
    let r4;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u3 = t3.length - 1, d3 = this.parts, [f3, v2] = N(t3, i5);
    if (this.el = _S.createElement(f3, e4), P.currentNode = this.el.content, 2 === i5 || 3 === i5) {
      const t4 = this.el.content.firstChild;
      t4.replaceWith(...t4.childNodes);
    }
    for (; null !== (r4 = P.nextNode()) && d3.length < u3; ) {
      if (1 === r4.nodeType) {
        if (r4.hasAttributes()) for (const t4 of r4.getAttributeNames()) if (t4.endsWith(h2)) {
          const i6 = v2[a3++], s4 = r4.getAttribute(t4).split(o3), e5 = /([.?@])?(.*)/.exec(i6);
          d3.push({ type: 1, index: l3, name: e5[2], strings: s4, ctor: "." === e5[1] ? I : "?" === e5[1] ? L : "@" === e5[1] ? z : H }), r4.removeAttribute(t4);
        } else t4.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r4.removeAttribute(t4));
        if (y2.test(r4.tagName)) {
          const t4 = r4.textContent.split(o3), i6 = t4.length - 1;
          if (i6 > 0) {
            r4.textContent = s2 ? s2.emptyScript : "";
            for (let s4 = 0; s4 < i6; s4++) r4.append(t4[s4], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r4.append(t4[i6], c3());
          }
        }
      } else if (8 === r4.nodeType) if (r4.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t4 = -1;
        for (; -1 !== (t4 = r4.data.indexOf(o3, t4 + 1)); ) d3.push({ type: 7, index: l3 }), t4 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t3, i5) {
    const s4 = l2.createElement("template");
    return s4.innerHTML = t3, s4;
  }
};
function M(t3, i5, s4 = t3, e4) {
  if (i5 === E) return i5;
  let h3 = void 0 !== e4 ? s4._$Co?.[e4] : s4._$Cl;
  const o5 = a2(i5) ? void 0 : i5._$litDirective$;
  return h3?.constructor !== o5 && (h3?._$AO?.(false), void 0 === o5 ? h3 = void 0 : (h3 = new o5(t3), h3._$AT(t3, s4, e4)), void 0 !== e4 ? (s4._$Co ??= [])[e4] = h3 : s4._$Cl = h3), void 0 !== h3 && (i5 = M(t3, h3._$AS(t3, i5.values), h3, e4)), i5;
}
var R = class {
  constructor(t3, i5) {
    this._$AV = [], this._$AN = void 0, this._$AD = t3, this._$AM = i5;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t3) {
    const { el: { content: i5 }, parts: s4 } = this._$AD, e4 = (t3?.creationScope ?? l2).importNode(i5, true);
    P.currentNode = e4;
    let h3 = P.nextNode(), o5 = 0, n4 = 0, r4 = s4[0];
    for (; void 0 !== r4; ) {
      if (o5 === r4.index) {
        let i6;
        2 === r4.type ? i6 = new k(h3, h3.nextSibling, this, t3) : 1 === r4.type ? i6 = new r4.ctor(h3, r4.name, r4.strings, this, t3) : 6 === r4.type && (i6 = new Z(h3, this, t3)), this._$AV.push(i6), r4 = s4[++n4];
      }
      o5 !== r4?.index && (h3 = P.nextNode(), o5++);
    }
    return P.currentNode = l2, e4;
  }
  p(t3) {
    let i5 = 0;
    for (const s4 of this._$AV) void 0 !== s4 && (void 0 !== s4.strings ? (s4._$AI(t3, s4, i5), i5 += s4.strings.length - 2) : s4._$AI(t3[i5])), i5++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t3, i5, s4, e4) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t3, this._$AB = i5, this._$AM = s4, this.options = e4, this._$Cv = e4?.isConnected ?? true;
  }
  get parentNode() {
    let t3 = this._$AA.parentNode;
    const i5 = this._$AM;
    return void 0 !== i5 && 11 === t3?.nodeType && (t3 = i5.parentNode), t3;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t3, i5 = this) {
    t3 = M(this, t3, i5), a2(t3) ? t3 === A || null == t3 || "" === t3 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t3 !== this._$AH && t3 !== E && this._(t3) : void 0 !== t3._$litType$ ? this.$(t3) : void 0 !== t3.nodeType ? this.T(t3) : d2(t3) ? this.k(t3) : this._(t3);
  }
  O(t3) {
    return this._$AA.parentNode.insertBefore(t3, this._$AB);
  }
  T(t3) {
    this._$AH !== t3 && (this._$AR(), this._$AH = this.O(t3));
  }
  _(t3) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t3 : this.T(l2.createTextNode(t3)), this._$AH = t3;
  }
  $(t3) {
    const { values: i5, _$litType$: s4 } = t3, e4 = "number" == typeof s4 ? this._$AC(t3) : (void 0 === s4.el && (s4.el = S2.createElement(V(s4.h, s4.h[0]), this.options)), s4);
    if (this._$AH?._$AD === e4) this._$AH.p(i5);
    else {
      const t4 = new R(e4, this), s5 = t4.u(this.options);
      t4.p(i5), this.T(s5), this._$AH = t4;
    }
  }
  _$AC(t3) {
    let i5 = C.get(t3.strings);
    return void 0 === i5 && C.set(t3.strings, i5 = new S2(t3)), i5;
  }
  k(t3) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i5 = this._$AH;
    let s4, e4 = 0;
    for (const h3 of t3) e4 === i5.length ? i5.push(s4 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s4 = i5[e4], s4._$AI(h3), e4++;
    e4 < i5.length && (this._$AR(s4 && s4._$AB.nextSibling, e4), i5.length = e4);
  }
  _$AR(t3 = this._$AA.nextSibling, s4) {
    for (this._$AP?.(false, true, s4); t3 !== this._$AB; ) {
      const s5 = i3(t3).nextSibling;
      i3(t3).remove(), t3 = s5;
    }
  }
  setConnected(t3) {
    void 0 === this._$AM && (this._$Cv = t3, this._$AP?.(t3));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t3, i5, s4, e4, h3) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t3, this.name = i5, this._$AM = e4, this.options = h3, s4.length > 2 || "" !== s4[0] || "" !== s4[1] ? (this._$AH = Array(s4.length - 1).fill(new String()), this.strings = s4) : this._$AH = A;
  }
  _$AI(t3, i5 = this, s4, e4) {
    const h3 = this.strings;
    let o5 = false;
    if (void 0 === h3) t3 = M(this, t3, i5, 0), o5 = !a2(t3) || t3 !== this._$AH && t3 !== E, o5 && (this._$AH = t3);
    else {
      const e5 = t3;
      let n4, r4;
      for (t3 = h3[0], n4 = 0; n4 < h3.length - 1; n4++) r4 = M(this, e5[s4 + n4], i5, n4), r4 === E && (r4 = this._$AH[n4]), o5 ||= !a2(r4) || r4 !== this._$AH[n4], r4 === A ? t3 = A : t3 !== A && (t3 += (r4 ?? "") + h3[n4 + 1]), this._$AH[n4] = r4;
    }
    o5 && !e4 && this.j(t3);
  }
  j(t3) {
    t3 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t3 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t3) {
    this.element[this.name] = t3 === A ? void 0 : t3;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t3) {
    this.element.toggleAttribute(this.name, !!t3 && t3 !== A);
  }
};
var z = class extends H {
  constructor(t3, i5, s4, e4, h3) {
    super(t3, i5, s4, e4, h3), this.type = 5;
  }
  _$AI(t3, i5 = this) {
    if ((t3 = M(this, t3, i5, 0) ?? A) === E) return;
    const s4 = this._$AH, e4 = t3 === A && s4 !== A || t3.capture !== s4.capture || t3.once !== s4.once || t3.passive !== s4.passive, h3 = t3 !== A && (s4 === A || e4);
    e4 && this.element.removeEventListener(this.name, this, s4), h3 && this.element.addEventListener(this.name, this, t3), this._$AH = t3;
  }
  handleEvent(t3) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t3) : this._$AH.handleEvent(t3);
  }
};
var Z = class {
  constructor(t3, i5, s4) {
    this.element = t3, this.type = 6, this._$AN = void 0, this._$AM = i5, this.options = s4;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t3) {
    M(this, t3);
  }
};
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ??= []).push("3.3.3");
var D = (t3, i5, s4) => {
  const e4 = s4?.renderBefore ?? i5;
  let h3 = e4._$litPart$;
  if (void 0 === h3) {
    const t4 = s4?.renderBefore ?? null;
    e4._$litPart$ = h3 = new k(i5.insertBefore(c3(), t4), t4, void 0, s4 ?? {});
  }
  return h3._$AI(t3), h3;
};

// node_modules/.pnpm/lit-element@4.2.2/node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t3 = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t3.firstChild, t3;
  }
  update(t3) {
    const r4 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t3), this._$Do = D(r4, this.renderRoot, this.renderOptions);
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
var NOW = shape({
  status: orNull(STATUS),
  plan_today: orNull(isString),
  next_change: orNull(shape({ at: isString, setpoint_c: isNumber }))
});
var PLANS = shape({ plans: listOf(shape({ id: isString, name: isString })), free_day: isString });
var ROOM = shape({
  id: isString,
  name: isString,
  thermostats: listOf(isString),
  entities: shape({ climate: orNull(isString), schedule: orNull(isString) }),
  imported: isBoolean,
  heating_on: isBoolean,
  scheduled: isBoolean,
  now: NOW,
  plans: PLANS,
  revision: isString
});
var DAY = shape({
  date: isString,
  label: shape({ day_type: isString, reason: isString, words: orNull(isString) })
});
var SNAPSHOT = shape({
  version: isString,
  running: isBoolean,
  is_admin: isBoolean,
  limits: shape({ min_c: isNumber, max_c: isNumber, step_c: isNumber, off_c: isNumber }),
  rooms: listOf(ROOM),
  days: listOf(DAY)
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
};

// frontend/src/state/store.js
var Store = class {
  /** An empty state. */
  constructor() {
    this.state = { snapshot: null, error: null };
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
   * A new snapshot: it replaces the last one and clears an error.
   * @param {import('../api/messages.js').Snapshot} snapshot
   */
  received(snapshot) {
    this.update({ snapshot, error: null });
  }
  /**
   * The subscription failed or a snapshot did not fit; the last snapshot stays shown.
   * @param {unknown} error
   */
  failed(error) {
    this.update({ error });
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
  working_day: "Werktag",
  free_day: "Freier Tag",
  reason_weekday: "",
  reason_weekend: "Wochenende",
  reason_holiday: "Feiertag",
  reason_exception: "Ausnahme",
  reason_keyword: "Kalender",
  state_paused: "Pausiert",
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
  failed: "Weekheat kann gerade nicht gelesen werden; das Gezeigte ist vielleicht nicht aktuell."
};

// frontend/src/i18n/en.js
var en_default = {
  title: "Weekheat",
  rooms: "Rooms",
  days: "The next days",
  today: "Today",
  tomorrow: "Tomorrow",
  wd_short: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  working_day: "Working day",
  free_day: "Free day",
  reason_weekday: "",
  reason_weekend: "Weekend",
  reason_holiday: "Public holiday",
  reason_exception: "Exception",
  reason_keyword: "Calendar",
  state_paused: "Paused",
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
  failed: "Weekheat cannot be read right now; what is shown may be out of date."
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
    outdated: version != null && version !== VERSION,
    actions
  };
}

// frontend/src/views/days.js
var DAY_MS = 24 * 60 * 60 * 1e3;
function dayName(model, date) {
  const { text, today } = model;
  const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  if (date === today) return text.today;
  if (date === tomorrow) return text.tomorrow;
  return text.wd_short[weekdayOf(date)];
}
function reasonOf(model, day) {
  const { reason, words, plan_name: plan } = day.label;
  return [model.text[reason], words, plan].filter(Boolean).join(" \xB7 ");
}
function dayView(model, day) {
  const { text, format } = model;
  const free = day.label.day_type === "free_day";
  const reason = reasonOf(model, day);
  return b2`<li class="day ${free ? "free" : ""}">
    <span class="day-name">${dayName(model, day.date)}</span>
    <span class="dim">${formatDayMonth(day.date, format)}</span>
    <span class="day-type">${free ? text.free_day : text.working_day}</span>
    ${reason ? b2`<span class="dim day-reason">${reason}</span>` : A}
  </li>`;
}
function daysView(model, days) {
  return b2`<ul class="days">${days.map((day) => dayView(model, day))}</ul>`;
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
  const state = room.now.status?.state;
  const words = state ? text[`state_${state}`] : text.loading;
  const plan = room.now.plan_today ? fill(text.plan_today, { plan: room.now.plan_today }) : "";
  return b2`<span class="state state-${state ?? "none"}">${words}</span>
    ${plan ? b2`<span class="dim">${plan}</span>` : A}`;
}
function roomView(model, room) {
  const { text, format } = model;
  const status = room.now.status;
  const setpoint = formatTemp(status?.setpoint_c, format);
  return b2`<li class="room">
    <div class="room-head">
      <h3>${room.name}</h3>
      <span class="temps">
        <span title=${text.current}>${formatTemp(status?.current_c, format)}</span>
        <span class="setpoint" title=${text.setpoint}>${setpoint}</span>
      </span>
    </div>
    <div class="room-lines">${statusLine(model, room)} ${nextChange(model, room)}</div>
  </li>`;
}
function roomsView(model, rooms) {
  if (!rooms.length) return b2`<p class="note">${model.text.no_rooms}</p>`;
  return b2`<ul class="rooms">${rooms.map((room) => roomView(model, room))}</ul>`;
}

// frontend/src/views/page.js
function notice(model) {
  const { text } = model;
  if (model.outdated)
    return b2`<div class="notice" role="alert">
      ${text.outdated}
      <button class="btn" @click=${model.actions.reload}>${text.reload}</button>
    </div>`;
  if (model.state.error) return b2`<div class="notice" role="alert">${text.failed}</div>`;
  return A;
}
function content(model) {
  const { snapshot } = model.state;
  const { text } = model;
  if (!snapshot) return b2`<p class="note">${text.loading}</p>`;
  if (!snapshot.running) return b2`<p class="note">${text.not_running}</p>`;
  return b2`<section aria-labelledby="rooms">
      <h2 id="rooms">${text.rooms}</h2>
      ${roomsView(model, snapshot.rooms)}
    </section>
    <section aria-labelledby="days">
      <h2 id="days">${text.days}</h2>
      ${daysView(model, snapshot.days)}
    </section>`;
}
function pageView(model, menu) {
  return b2`<header>${menu}<h1>${model.text.title}</h1></header>
    <main>${notice(model)}${content(model)}</main>`;
}

// frontend/src/views/styles.js
var STYLES = i`
  :host {
    display: block;
    min-height: 100%;
    background: var(--primary-background-color);
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, Roboto, sans-serif);
    --wh-free: var(--success-color, #43a047);
    --wh-manual: var(--warning-color, #ffa000);
    --wh-bad: var(--error-color, #db4437);
    --wh-heat: var(--state-climate-heat-color, #ff8a50);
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
  .rooms,
  .days {
    background: var(--card-background-color, #fff);
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color, #e0e0e0);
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
  .setpoint {
    color: var(--wh-heat);
    font-weight: 500;
  }
  .room-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 4px;
    font-size: 0.92em;
  }
  .state-manual,
  .state-window {
    color: var(--wh-manual);
  }
  .state-unreachable {
    color: var(--wh-bad);
  }
  .day {
    display: grid;
    grid-template-columns: 5.5em 4em 1fr;
    gap: 2px 8px;
    align-items: baseline;
  }
  .day-name {
    font-weight: 500;
  }
  .day.free .day-type {
    color: var(--wh-free);
  }
  .day-reason {
    grid-column: 3;
    font-size: 0.9em;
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

// frontend/src/elements/panel.js
var TICK_MS = 60 * 1e3;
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
    this.store = new Store();
    this.gateway = new Gateway();
    this.subscription = null;
    this.timer = null;
    this.store.subscribe(() => this.requestUpdate());
  }
  /**
   * Home Assistant's object changed: use it, and subscribe once there is one.
   * @param {Map<string, unknown>} changed
   */
  willUpdate(changed) {
    if (changed.has("hass")) this.start();
  }
  /** On the page: subscribe and tick. */
  connectedCallback() {
    super.connectedCallback();
    this.start();
  }
  /** Off the page: end the subscription and the timer. */
  disconnectedCallback() {
    super.disconnectedCallback();
    this.stop();
  }
  /** Subscribe and start the timer, once on the page and given Home Assistant. */
  start() {
    if (this.hass) this.gateway.use(this.hass);
    if (!this.isConnected || !this.hass || this.subscription) return;
    const failed = (error) => {
      console.warn("Weekheat:", error);
      this.store.failed(error);
    };
    this.subscription = this.gateway.subscribe((snapshot) => this.store.received(snapshot), failed);
    this.subscription.catch(failed);
    this.timer = setInterval(() => this.requestUpdate(), TICK_MS);
  }
  /** End the subscription and the timer. */
  async stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const subscription = this.subscription;
    this.subscription = null;
    if (subscription) await (await subscription)();
  }
  /**
   * The page.
   * @returns {unknown}
   */
  render() {
    if (!this.hass) return A;
    const sources = { state: this.store.state, hass: this.hass, now: /* @__PURE__ */ new Date() };
    const model = viewModel(sources, { reload: () => location.reload() });
    const menu = this.narrow ? b2`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : A;
    return pageView(model, menu);
  }
};

// frontend/src/index.js
if (defineElement("weekheat-panel", WeekheatPanel))
  console.info(`%c WEEKHEAT %c ${VERSION} `, "background:#ff8a50;color:#fff", "");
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
*/
