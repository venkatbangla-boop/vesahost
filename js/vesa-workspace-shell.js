/* VESA-UNIFIED-PAGE-SHELL-v2: one app-neutral authenticated workspace shell. */
(function (global) {
  'use strict';

  const MENU_ORDER = Object.freeze(['Home', 'File', 'Edit', 'View', 'Tools', 'Help']);
  const SAVE_STATES = Object.freeze({ saving: 'Saving…', saved: 'Saved on this device', unsaved: 'Unsaved changes', failed: 'Could not save — download a saved copy' });
  const ui = value => global.VesaPrefs?.ui?.(value) || value;
  const text = value => String(value == null ? '' : value);
  const escape = value => text(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function descriptor(input) {
    const value = input || {};
    if (!text(value.id).trim() || !text(value.name).trim()) throw new TypeError('A workspace descriptor needs an id and name.');
    return Object.freeze({ id: text(value.id).trim(), name: text(value.name).trim(), layout: value.layout === 'directory' ? 'directory' : 'workspace', route: text(value.route || '/apps/'), appCentreRoute: text(value.appCentreRoute || '/apps/'), logo: text(value.logo || '/assets/vesa-logo-black.png'), savedState: text(value.savedState || SAVE_STATES.saved), userLabel: text(value.userLabel || ''), userRole: text(value.userRole || ''), contentTarget: text(value.contentTarget || 'main').trim() || 'main', menuLabels: Object.freeze({ ...(value.menuLabels || {}) }) });
  }

  class VesaWorkspaceShell {
    constructor(options) {
      const config = options || {};
      if (!config.root || !config.root.ownerDocument) throw new TypeError('A workspace root is required.');
      this.root = config.root;
      this.document = config.root.ownerDocument;
      this.descriptor = descriptor(config.descriptor);
      this.callbacks = config.callbacks || {};
      this._mounted = false;
      this._settingsDialog = null;
      this._settingsReturnFocus = null;
      this._mainContent = null;
      this._onClick = event => this._handleClick(event);
      this._onKeydown = event => this._handleKeydown(event);
      this._onDocumentClick = event => this._handleDocumentClick(event);
      this._onResize = () => this.measure();
      this._savedSource = this.descriptor.savedState;
      this._onLocale = () => this.refreshLocale();
    }

    mount() {
      if (this._mounted) return this.element;
      if (this.root.querySelector('.vesa-workspace')) throw new Error('A VESA workspace shell is already mounted in this root.');
      const target = this._prepareMainContent();
      const nav = MENU_ORDER.map(name => `<button type="button" class="vesa-workspace__menu" data-vesa-menu="${name}" aria-label="${escape(this.descriptor.menuLabels[name] || ui(name))}">${escape(this.descriptor.menuLabels[name] || ui(name))}</button>`).join('');
      const element = this.document.createElement('header');
      element.className = 'vesa-workspace';
      element.setAttribute('data-vesa-workspace', this.descriptor.id);
      element.setAttribute('data-menu-open', 'false');
      // A directory has no record or document to edit. Keep the shared account actions,
      // but render no command drawer or save status; other workspaces retain the same markup.
      const isDirectory = this.descriptor.layout === 'directory';
      element.dataset.workspaceLayout = this.descriptor.layout;
      const currentPage = `<a class="vesa-workspace__app vesa-workspace__app-current" href="${escape(this.descriptor.route)}" aria-current="page" title="${escape(ui(this.descriptor.name))}"><span class="vesa-workspace__app-label">${escape(ui(this.descriptor.name))}</span></a>`;
      const breadcrumb = `<div class="vesa-workspace__breadcrumb" aria-label="${escape(ui("Current VESA workspace"))}">${isDirectory ? '' : `<a class="vesa-workspace__app-centre" href="${escape(this.descriptor.appCentreRoute)}">${escape(ui("App Centre"))}</a><span aria-hidden="true">›</span>`}${currentPage}</div>`;
      const accountActions = `<button type="button" data-vesa-user>${escape(ui("Settings"))}</button>${this.descriptor.userRole === 'admin' ? `<a href="/admin/" data-vesa-admin>${escape(ui("Admin"))}</a>` : ''}${global.VesaAuth?.session?.() ? `<button type="button" data-vesa-logout>${escape(ui("Logout"))}</button>` : ''}`;
      const account = `<div class="vesa-workspace__user">${isDirectory ? '' : `<span class="vesa-workspace__saved" data-vesa-saved role="status" aria-live="polite" aria-atomic="true">${escape(ui(this.descriptor.savedState))}</span>${this.descriptor.userLabel ? `<span class="vesa-workspace__user-label">${escape(this.descriptor.userLabel)}</span>` : ''}`}${accountActions}</div>`;
      const commands = isDirectory ? account : `<button type="button" class="vesa-workspace__mobile-menu" data-vesa-mobile-menu aria-expanded="false" aria-controls="vesaWorkspaceDrawer">${escape(ui("Menu"))}</button><div class="vesa-workspace__drawer" id="vesaWorkspaceDrawer"><nav class="vesa-workspace__nav" aria-label="${escape(ui("VESA workspace menu"))}">${nav}</nav>${account}</div>`;
      element.innerHTML = `<a class="vesa-skip-link" data-vesa-skip href="#${escape(target?.id || 'vesaMainContent')}">${escape(ui("Skip to main content"))}</a><a class="vesa-workspace__brand" href="/" aria-label="${escape(ui("VESA home"))}"><img src="${escape(this.descriptor.logo)}" alt="VESA"></a>${breadcrumb}${commands}`;
      const legacyAuthBar = this.root.querySelector(':scope > .app-user-bar');
      legacyAuthBar?.remove();
      this.document.documentElement?.style.removeProperty('--vesa-auth-bar-height');
      this.root.prepend(element);
      this.element = element;
      this._mounted = true;
      this.element.addEventListener('click', this._onClick);
      this.element.addEventListener('keydown', this._onKeydown);
      this.document.addEventListener('click', this._onDocumentClick);
      global.addEventListener?.('resize', this._onResize, { passive: true });
      global.addEventListener?.('vesa-preferences-change', this._onLocale);
      this.refreshLocale();
      this.measure();
      return element;
    }

    /** Refresh only authored shell/dialog text in place. Command IDs and focused controls stay intact. */
    refreshLocale() {
      if (!this.element) return;
      const setText=(selector,source)=>{const el=this.element.querySelector(selector);if(el)el.textContent=ui(source);};
      const setAria=(selector,source)=>this.element.querySelector(selector)?.setAttribute('aria-label',ui(source));
      for(const name of MENU_ORDER){
        const node=this.element.querySelector('[data-vesa-menu="'+name+'"]');
        if(node){const label=ui(name);node.textContent=label;node.setAttribute('aria-label',label);}
      }
      setText('[data-vesa-skip]','Skip to main content');
      setText('.vesa-workspace__app-centre','App Centre');
      setText('.vesa-workspace__app-label',this.descriptor.name);
      this.element.querySelector('.vesa-workspace__app-current')?.setAttribute('title',ui(this.descriptor.name));
      setText('[data-vesa-mobile-menu]','Menu');
      setText('[data-vesa-saved]',this._savedSource);
      setText('[data-vesa-user]','Settings');
      setText('[data-vesa-admin]','Admin');
      setText('[data-vesa-logout]','Logout');
      setAria('.vesa-workspace__brand','VESA home');
      setAria('.vesa-workspace__breadcrumb','Current VESA workspace');
      setAria('.vesa-workspace__nav','VESA workspace menu');
      const dialog=this._settingsDialog;
      if(dialog){
        dialog.querySelector('#vesaSettingsTitle').textContent=ui('Settings');
        dialog.querySelector('header p:last-child').textContent=ui('Language and appearance apply to this browser. Saved records and entered values are unchanged.');
        dialog.querySelector('header button').setAttribute('aria-label',ui('Close settings'));
        dialog.querySelector('footer button').textContent=ui('Close');
      }
      this.measure();
    }

    measure() {
      if (!this.element) return 0;
      const height = Math.ceil(this.element.getBoundingClientRect().height || this.element.offsetHeight || 0);
      this.root.style.setProperty('--vesa-workspace-height', `${height}px`);
      return height;
    }

    _prepareMainContent() {
      let target = null;
      try { target = this.document.querySelector(this.descriptor.contentTarget); } catch { target = null; }
      if (!target) return null;
      if (this._mainContent !== target && this._mainContent?.dataset.vesaGeneratedMainId === 'true') {
        this._mainContent.removeAttribute('id');
        delete this._mainContent.dataset.vesaGeneratedMainId;
      }
      this._mainContent = target;
      if (!target.id) {
        target.id = 'vesaMainContent';
        target.dataset.vesaGeneratedMainId = 'true';
      }
      if (!target.hasAttribute('tabindex')) {
        target.tabIndex = -1;
        target.dataset.vesaGeneratedMainTabindex = 'true';
      }
      this.element?.querySelector('[data-vesa-skip]')?.setAttribute('href', `#${target.id}`);
      return target;
    }

    _focusMainContent(event) {
      event?.preventDefault?.();
      const target = this._prepareMainContent();
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ behavior: global.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }

    setSavedState(state) {
      this._savedSource=SAVE_STATES[state] || text(state);
      const value = ui(this._savedSource);
      const target = this.element?.querySelector('[data-vesa-saved]');
      if (target) target.textContent = value;
      return value;
    }

    /** Open the platform-owned language/theme controls without exposing app data to the shell. */
    openSettings() {
      if (!global.VesaPrefs?.controls || !this.document?.body) return this.callbacks.settings?.(this.descriptor);
      if (!this._settingsDialog) {
        const dialog = this.document.createElement('dialog');
        dialog.className = 'vesa-settings-dialog';
        dialog.setAttribute('data-vesa-settings', 'true');
        dialog.setAttribute('aria-labelledby', 'vesaSettingsTitle');
        dialog.innerHTML = `<form method="dialog"><header><div><p class="vesa-settings-kicker">VESA</p><h2 id="vesaSettingsTitle">${escape(ui("Settings"))}</h2><p>${escape(ui("Language and appearance apply to this browser. Saved records and entered values are unchanged."))}</p></div><button type="submit" aria-label="${escape(ui("Close settings"))}">×</button></header><div class="vesa-settings-body">${global.VesaPrefs.controls()}</div><footer><button type="submit">${escape(ui("Close"))}</button></footer></form>`;
        this.document.body.append(dialog);
        global.VesaPrefs.wire?.(dialog);
        dialog.addEventListener('close', () => {
          const target = this._settingsReturnFocus;
          this._settingsReturnFocus = null;
          if (target?.isConnected) target.focus({ preventScroll: true });
        });
        this._settingsDialog = dialog;
      }
      this._settingsReturnFocus = this.element?.querySelector('[data-vesa-user]') || this.element;
      this.refreshLocale();
      this._settingsDialog.querySelector('[data-pref-language]')?.focus({ preventScroll: true });
      if (!this._settingsDialog.open) this._settingsDialog.showModal();
      return this._settingsDialog;
    }

    _handleClick(event) {
      if (event.target.closest?.('[data-vesa-skip]')) return this._focusMainContent(event);
      const menu = event.target.closest?.('[data-vesa-menu]');
      if (menu) return this.callbacks.menu?.(menu.dataset.vesaMenu, this.descriptor);
      if (event.target.closest?.('[data-vesa-user]')) return this.openSettings();
      if (event.target.closest?.('[data-vesa-logout]')) {
        if (this.callbacks.logout) return this.callbacks.logout(this.descriptor);
        global.VesaAuth?.logout?.();
        if (global.location) global.location.href = '/apps/';
        return;
      }
      const mobile = event.target.closest?.('[data-vesa-mobile-menu]');
      if (mobile) {
        const open = this.element.dataset.menuOpen !== 'true';
        this.element.dataset.menuOpen = String(open);
        mobile.setAttribute('aria-expanded', String(open));
        if (open) this.element.querySelector('[data-vesa-menu]')?.focus();
      }
    }

    _handleDocumentClick(event) {
      const fromDialog = event.composedPath?.().some(node => node?.matches?.('dialog,[role="dialog"]'));
      if (!this.element || this.element.dataset.menuOpen !== 'true' || this.element.contains(event.target) || fromDialog) return;
      this._closeMobileMenu(false);
    }

    _closeMobileMenu(returnFocus) {
      if (!this.element) return;
      this.element.dataset.menuOpen = 'false';
      const mobile = this.element.querySelector('[data-vesa-mobile-menu]');
      mobile?.setAttribute('aria-expanded', 'false');
      if (returnFocus) mobile?.focus();
    }

    _handleKeydown(event) {
      if (event.key !== 'Escape' || this.element.dataset.menuOpen !== 'true') return;
      event.preventDefault();
      this._closeMobileMenu(true);
    }

    destroy() {
      if (!this._mounted) return;
      this.element.removeEventListener('click', this._onClick);
      this.element.removeEventListener('keydown', this._onKeydown);
      this.document.removeEventListener('click', this._onDocumentClick);
      global.removeEventListener?.('resize', this._onResize);
      global.removeEventListener?.('vesa-preferences-change', this._onLocale);
      this._settingsDialog?.remove();
      this._settingsDialog = null;
      if (this._mainContent?.dataset.vesaGeneratedMainId === 'true') { this._mainContent.removeAttribute('id'); delete this._mainContent.dataset.vesaGeneratedMainId; }
      if (this._mainContent?.dataset.vesaGeneratedMainTabindex === 'true') { this._mainContent.removeAttribute('tabindex'); delete this._mainContent.dataset.vesaGeneratedMainTabindex; }
      this._mainContent = null;
      this.element.remove();
      this._mounted = false;
      this.element = null;
    }
  }

  global.VesaWorkspaceShell = Object.freeze({ MENU_ORDER, SAVE_STATES, descriptor, VesaWorkspaceShell });
}(window));
