// AI Prompt Architect - Main Application Script (Flask Version)
class PromptArchitectApp {
  constructor() {
    this.currentFileHandle = null;
    this.treeData = null;
    this.base = '';
    this.filterRe = null;
    this.currentMarkdownContent = '';
    
    this.initializeElements();
    this.setupEventListeners();
    this.initializeApp();
  }

  initializeElements() {
    // Button elements
    this.btnLoad = document.getElementById('btnLoad');
    this.btnSave = document.getElementById('btnSave');
    this.btnSaveAs = document.getElementById('btnSaveAs');
    this.loadBaseBtn = document.getElementById('loadBase');
    this.regenerateContextBtn = document.getElementById('regenerateContext');
    this.downloadBtn = document.getElementById('download');

    // Input elements
    this.basePathInput = document.getElementById('basePath');
    this.filterInput = document.getElementById('filter');
    this.roleEl = document.getElementById('role');
    this.taskEl = document.getElementById('task');
    this.requirementsEl = document.getElementById('requirements');
    this.promptChainEl = document.getElementById('promptChain');
    this.folderStructureEl = document.getElementById('folderStructure');
    this.contextEl = document.getElementById('context');

    // Display elements
    this.loadedFileLabel = document.getElementById('loadedFile');
    this.treeContainer = document.getElementById('treeContainer');
    this.terminal = document.getElementById('terminal');

    // Preview elements
    this.previewLink = document.getElementById('previewLink');
    this.previewFormatted = document.getElementById('previewFormatted');
    this.previewMarkup = document.getElementById('previewMarkup');
    this.copyToClipboardBtn = document.getElementById('copyToClipboard');
  }

  setupEventListeners() {
    // File operations
    this.btnLoad.addEventListener('click', () => this.handleLoad());
    this.btnSave.addEventListener('click', () => this.handleSave());
    this.btnSaveAs.addEventListener('click', () => this.handleSaveAs());
    this.loadBaseBtn.addEventListener('click', () => this.handleLoadBase());

    // Tree operations
    this.filterInput.addEventListener('input', () => this.handleFilterChange());
    this.basePathInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') this.handleLoadBase();
    });

    // Context operations
    this.regenerateContextBtn.addEventListener('click', () => this.regenerateContext());
    this.downloadBtn.addEventListener('click', () => this.downloadPrompt());

    // Preview functionality
    this.previewLink.addEventListener('click', (e) => {
      e.preventDefault();
      this.showPreview();
    });

    this.copyToClipboardBtn.addEventListener('click', () => this.copyToClipboard());

    // Auto-save on content changes
    ['role', 'task', 'requirements', 'promptChain'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.saveState());
    });

    // Initialize menu functionality
    this.initMenuFunctionality();
  }

  initializeApp() {
    this.initResizableSplit();
    this.loadTree();
    this.loadState();
    this.configureMarked();
  }

  // Menu Functionality
  initMenuFunctionality() {
    // Close all submenus when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.menu-item')) {
        this.closeAllSubmenus();
      }
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAllSubmenus();
    });

    // Menu item event handlers
    this.setupMenuHandlers();
  }

  setupMenuHandlers() {
    const menuHandlers = {
      // File menu
      'menuNew': () => this.handleNewProject(),
      'menuOpen': () => this.btnLoad.click(),
      'menuSave': () => this.btnSave.click(),
      'menuSaveAs': () => this.btnSaveAs.click(),
      'menuExportZip': () => this.exportZip(),
      'menuExportSelected': () => this.exportSelectedFiles(),
      'menuExit': () => this.handleExit(),

      // Edit menu
      'menuUndo': () => this.execCommand('undo', 'Undo performed'),
      'menuRedo': () => this.execCommand('redo', 'Redo performed'),
      'menuCut': () => this.execCommand('cut'),
      'menuCopy': () => this.execCommand('copy'),
      'menuPaste': () => this.execCommand('paste'),

      // View menu
      'menuRefresh': () => this.handleRefresh(),
      'menuRegenerateContext': () => this.regenerateContext(),
      'menuPreview': () => this.previewLink.click(),

      // Tools menu
      'menuDownload': () => this.downloadBtn.click(),
      'menuExportMarkup': () => this.exportMarkup(),
      'menuSettings': () => this.showSettings(),

      // Help menu
      'menuAbout': () => this.showAbout()
    };

    // Attach event listeners
    Object.entries(menuHandlers).forEach(([id, handler]) => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('click', (e) => {
          e.preventDefault();
          handler();
          this.closeAllSubmenus();
        });
      }
    });
  }

  closeAllSubmenus() {
    document.querySelectorAll('.menu-link').forEach(link => {
      link.classList.remove('active');
    });
  }

  // Resizable Split Functionality
  initResizableSplit() {
    const leftPanel = document.querySelector('.left-slit');
    const resizeHandle = document.getElementById('resizeHandle');
    
    let isResizing = false;
    
    resizeHandle.addEventListener('mousedown', (e) => {
      isResizing = true;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });
    
    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;
      
      const container = document.querySelector('.container-fluid');
      const containerRect = container.getBoundingClientRect();
      const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
      
      // Constrain between min and max
      const minWidth = 20;
      const maxWidth = 70;
      
      if (newWidth >= minWidth && newWidth <= maxWidth) {
        leftPanel.style.width = `${newWidth}%`;
        leftPanel.style.flex = `0 0 ${newWidth}%`;
      }
    });
    
    document.addEventListener('mouseup', () => {
      if (isResizing) {
        isResizing = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  }

  // Terminal Logging
  logTerminal(message) {
    if (!this.terminal) return;
    
    const line = document.createElement('div');
    line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    this.terminal.appendChild(line);
    this.terminal.scrollTop = this.terminal.scrollHeight;
  }

  // Tree Operations
  async loadTree() {
    this.terminal.innerHTML = '';
    const filter = this.filterInput.value.trim();
    this.filterRe = filter ? this.wildcardToRegExp(filter) : null;
    
    try {
      const response = await fetch(`/api/tree?base=${encodeURIComponent(this.base)}&filter=${encodeURIComponent(filter || '')}`);
      const data = await response.json();
      
      this.treeData = data.tree || [];
      window.currentTreeData = this.treeData;
      
      this.renderTree();
      this.logTerminal(`Loaded folder: ${this.base || data.base || '.'}`);
      return true;
    } catch (error) {
      this.logTerminal(`Error loading folder: ${error.message}`);
      return false;
    }
  }

  wildcardToRegExp(wildcard) {
    if (!wildcard) return null;
    
    // Escape special regex characters except * and ?
    const escaped = wildcard.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    
    // Replace * with .* and ? with .
    const regexString = '^' + escaped.replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    
    return new RegExp(regexString, 'i');
  }

  renderTree() {
    this.treeContainer.innerHTML = '';
    
    if (!this.treeData) return;
    
    this.treeData.forEach(node => {
      this.treeContainer.appendChild(this.createNodeElement(node, 0));
    });
  }

  createNodeElement(node, level = 0) {
    const wrapper = document.createElement('div');
    wrapper.className = 'tree-node';

    const row = document.createElement('div');
    row.className = 'node-row';

    // Add indentation
    for (let i = 0; i < level; i++) {
      const indent = document.createElement('span');
      indent.className = 'tree-indent';
      row.appendChild(indent);
    }

    // Toggle button
    const toggle = document.createElement('span');
    toggle.className = 'toggle-btn tree-icon';
    toggle.style.cursor = node.type === 'directory' ? 'pointer' : 'default';
    
    if (node.type === 'directory') {
      toggle.innerHTML = `<i class="bi bi-caret-down-fill"></i>`;
    } else {
      toggle.innerHTML = `<i class="bi bi-dot"></i>`;
    }
    row.appendChild(toggle);

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.path = node.path;
    checkbox.dataset.type = node.type;
    if (node.type === 'directory') checkbox.checked = true;
    
    checkbox.addEventListener('click', (event) => event.stopPropagation());
    row.appendChild(checkbox);

    // Label with icon
    const label = document.createElement('span');
    label.className = 'node-label tree-icon';
    label.style.cursor = 'pointer';
    
    const icon = document.createElement('i');
    icon.className = node.type === 'directory' 
      ? 'bi bi-folder-fill text-warning'
      : 'bi bi-file-earmark-text';
    icon.style.marginRight = '6px';
    
    label.appendChild(icon);
    label.appendChild(document.createTextNode(node.name));
    row.appendChild(label);

    wrapper.appendChild(row);

    // Handle directories with children
    if (node.type === 'directory') {
      const childrenWrapper = document.createElement('div');
      childrenWrapper.className = 'node-children';
      
      if (node.children?.length) {
        node.children.forEach(child => {
          if (['__pycache__'].includes(child.name)) return;
          if (child.type === 'directory' || !this.filterRe || this.filterRe.test(child.name)) {
            childrenWrapper.appendChild(this.createNodeElement(child, level + 1));
          }
        });
      }
      
      wrapper.appendChild(childrenWrapper);

      // Toggle functionality
      toggle.addEventListener('click', (event) => {
        event.stopPropagation();
        this.toggleDirectory(childrenWrapper, toggle);
      });

      label.addEventListener('click', (event) => {
        event.stopPropagation();
        toggle.click();
      });

      // Checkbox cascade
      checkbox.addEventListener('change', () => {
        const isChecked = checkbox.checked;
        const childCheckboxes = childrenWrapper.querySelectorAll('input[type=checkbox]');
        
        requestAnimationFrame(() => {
          childCheckboxes.forEach(childCheckbox => {
            if (childCheckbox.dataset.type === 'directory') {
              childCheckbox.checked = isChecked;
            } else if (isChecked) {
              childCheckbox.checked = true;
            }
          });
          this.propagateCheckboxState(checkbox);
        });
      });
    } else {
      // File checkbox handling
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) this.propagateCheckboxState(checkbox);
      });

      label.addEventListener('click', (event) => {
        event.stopPropagation();
        checkbox.checked = !checkbox.checked;
        if (checkbox.checked) this.propagateCheckboxState(checkbox);
      });
    }

    return wrapper;
  }

  toggleDirectory(childrenWrapper, toggle) {
    const willCollapse = !childrenWrapper.classList.contains('collapsed');
    
    if (willCollapse) {
      this.collapseElement(childrenWrapper);
      toggle.innerHTML = `<i class="bi bi-caret-right-fill"></i>`;
    } else {
      this.expandElement(childrenWrapper);
      toggle.innerHTML = `<i class="bi bi-caret-down-fill"></i>`;
    }
  }

  collapseElement(element) {
    if (!element) return;
    
    const currentHeight = element.scrollHeight;
    element.style.maxHeight = currentHeight + 'px';
    void element.offsetHeight; // Force layout
    element.classList.add('collapsed');
    element.style.maxHeight = '0px';
  }

  expandElement(element) {
    if (!element) return;
    
    element.classList.remove('collapsed');
    const currentHeight = element.scrollHeight;
    element.style.maxHeight = '0px';
    void element.offsetHeight; // Force layout
    element.style.maxHeight = currentHeight + 'px';
    
    const onTransitionEnd = () => {
      element.style.maxHeight = '';
      element.removeEventListener('transitionend', onTransitionEnd);
    };
    element.addEventListener('transitionend', onTransitionEnd);
  }

  propagateCheckboxState(checkbox) {
    let parentWrapper = checkbox.closest('.node-children');
    
    while (parentWrapper) {
      const parentRow = parentWrapper.previousElementSibling;
      if (!parentRow) break;
      
      const parentCheckbox = parentRow.querySelector('input[type=checkbox]');
      if (!parentCheckbox) break;
      
      parentCheckbox.checked = true;
      parentWrapper = parentWrapper.parentElement.closest('.node-children');
    }
  }

  getSelectedPaths() {
    return Array.from(document.querySelectorAll('#treeContainer input[type=checkbox]:checked'))
      .map(checkbox => checkbox.dataset.path);
  }

  getSelectedFiles() {
    return Array.from(document.querySelectorAll('#treeContainer input[type=checkbox]:checked'))
      .filter(checkbox => checkbox.dataset.type === 'file')
      .map(checkbox => checkbox.dataset.path);
  }

  // Select paths and report missing ones
  async selectPaths(selectedPaths) {
    if (!Array.isArray(selectedPaths) || selectedPaths.length === 0) return;
    
    const missingPaths = [];
    const foundPaths = [];
    
    // Clear all checkboxes first
    document.querySelectorAll('#treeContainer input[type=checkbox]').forEach(cb => {
      cb.checked = false;
    });
    
    // Try to select each path
    selectedPaths.forEach(path => {
      const checkbox = document.querySelector(`#treeContainer input[type=checkbox][data-path="${path}"]`);
      if (checkbox) {
        checkbox.checked = true;
        foundPaths.push(path);
        
        // Trigger change event to update parent checkboxes
        const event = new Event('change');
        checkbox.dispatchEvent(event);
        
        // Ensure parent directories are expanded
        this.expandToPath(path);
      } else {
        missingPaths.push(path);
      }
    });
    
    // Log results to terminal
    if (foundPaths.length > 0) {
      this.logTerminal(`Selected ${foundPaths.length} items from saved state`);
    }
    
    if (missingPaths.length > 0) {
      this.logTerminal(`Warning: ${missingPaths.length} items not found in tree:`);
      missingPaths.forEach(path => {
        this.logTerminal(`  - ${path}`);
      });
      this.logTerminal('This might be due to wrong paths or new files added to folder');
    }
  }

  // Expand tree to show a specific path
  expandToPath(path) {
    const parts = path.split('/');
    let currentPath = '';
    
    for (let i = 0; i < parts.length - 1; i++) {
      currentPath = currentPath ? `${currentPath}/${parts[i]}` : parts[i];
      const directoryCheckbox = document.querySelector(`#treeContainer input[type=checkbox][data-path="${currentPath}"][data-type="directory"]`);
      if (directoryCheckbox) {
        const toggle = directoryCheckbox.closest('.node-row').querySelector('.toggle-btn');
        const childrenWrapper = directoryCheckbox.closest('.tree-node').querySelector('.node-children');
        if (childrenWrapper && childrenWrapper.classList.contains('collapsed')) {
          this.expandElement(childrenWrapper);
          toggle.innerHTML = `<i class="bi bi-caret-down-fill"></i>`;
        }
      }
    }
  }

  // Context Generation
  async regenerateContext() {
    const selectedPaths = this.getSelectedPaths();
    
    if (!selectedPaths.length) {
      this.folderStructureEl.value = '';
      this.contextEl.value = '';
      this.logTerminal('No items selected');
      return;
    }

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base: this.base, selectedPaths })
      });

      const data = await response.json();
      const prompt = data.prompt || '';

      // Extract folder structure
      const folderMatch = prompt.match(/## Folder Structure\n\n```\n([\s\S]*?)\n```/);
      this.folderStructureEl.value = folderMatch ? folderMatch[1].trim() : '';

      // Extract context
      const contextIndex = prompt.indexOf('## Context');
      const context = contextIndex >= 0 ? prompt.slice(contextIndex) : '';
      this.contextEl.value = context.trim();

      this.logTerminal(`Generated prompt for ${selectedPaths.length} selected items`);
      await this.saveState();
    } catch (error) {
      this.logTerminal(`Error generating context: ${error.message}`);
    }
  }

  // File Operations
  async handleLoadBase() {
    // Check if basePathInput is readonly (loaded from state)
    if (this.basePathInput.readOnly) {
      // Allow user to change path if it's from saved state
      this.basePathInput.readOnly = false;
      this.loadedFileLabel.textContent = 'No file';
      this.currentFileHandle = null;
    }
    
    this.base = this.basePathInput.value.trim();
    await this.loadTree();
    await this.saveState();
  }

  async handleLoad() {
    try {
      // Show folder selection dialog
      if (window.showDirectoryPicker) {
        const directoryHandle = await window.showDirectoryPicker();
        
        // Set the base path
        this.basePathInput.value = directoryHandle.name;
        this.base = directoryHandle.name;
        this.basePathInput.readOnly = false;
        
        await this.loadTree();
        await this.saveState();
        
        this.loadedFileLabel.textContent = `Loaded folder: ${directoryHandle.name}`;
        this.logTerminal(`Folder loaded: ${directoryHandle.name}`);
      } else {
        // Fallback for browsers without showDirectoryPicker
        const input = document.createElement('input');
        input.type = 'file';
        input.webkitdirectory = true;
        input.multiple = true;
        
        input.onchange = async (event) => {
          const files = event.target.files;
          if (!files.length) return;
          
          // Get folder path from first file
          const filePath = files[0].webkitRelativePath;
          const folderName = filePath.split('/')[0];
          
          this.basePathInput.value = folderName;
          this.base = folderName;
          this.basePathInput.readOnly = false;
          
          await this.loadTree();
          await this.saveState();
          
          this.loadedFileLabel.textContent = `Loaded folder: ${folderName}`;
          this.logTerminal(`Folder loaded: ${folderName}`);
        };
        
        input.click();
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Load failed:', error);
        alert(`Load failed: ${error.message}`);
      }
    }
  }

  async handleFilterChange() {
    await this.loadTree();
    await this.saveState();
  }

  async handleRefresh() {
    await this.loadTree();
    this.logTerminal('Tree refreshed');
  }

  // State Management
  async saveState() {
    const state = {
      basePath: this.basePathInput.value,
      filter: this.filterInput.value,
      role: this.roleEl.value,
      task: this.taskEl.value,
      requirements: this.requirementsEl.value,
      promptChain: this.promptChainEl.value || '',
      selectedPaths: this.getSelectedPaths()
      // NOTE: treeData is NOT saved to state as requested
    };

    try {
      await fetch('/api/saveState', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      });
    } catch (error) {
      console.error('Failed to save state:', error);
    }
  }

  async loadState() {
    try {
      const response = await fetch('/api/loadState');
      const state = await response.json();
      
      if (!state) return;

      // Restore simple values
      if (state.basePath) {
        this.basePathInput.value = state.basePath;
        this.basePathInput.readOnly = true;  // Make it readonly as requested
      }
      if (state.filter) this.filterInput.value = state.filter;
      if (state.role) this.roleEl.value = state.role;
      if (state.task) this.taskEl.value = state.task;
      if (state.requirements) this.requirementsEl.value = state.requirements;
      if (state.promptChain) this.promptChainEl.value = state.promptChain;

      // Load tree from basePath (not from saved state)
      if (state.basePath) {
        this.base = state.basePath;
        const treeLoaded = await this.loadTree();
        
        if (treeLoaded && Array.isArray(state.selectedPaths)) {
          // Select paths after tree is loaded
          await this.selectPaths(state.selectedPaths);
        }
      }
    } catch (error) {
      console.error('Failed to load state:', error);
    }
  }

  // File System Operations
  buildSaveData() {
    return {
      // NOTE: treeData is NOT included as requested
      basePath: this.basePathInput.value || '',
      filter: this.filterInput.value || '',
      role: this.roleEl.value,
      task: this.taskEl.value,
      requirements: this.requirementsEl.value,
      folderStructure: this.folderStructureEl.value,
      context: this.contextEl.value,
      promptChain: this.promptChainEl.value || '',
      terminal: this.terminal?.innerText || '',
      selectedPaths: this.getSelectedPaths()
    };
  }

  async saveToFile(fileHandle) {
    const data = this.buildSaveData();
    
    try {
      if (fileHandle && fileHandle.createWritable) {
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(data, null, 2));
        await writable.close();
        return fileHandle.name || 'state.json';
      } else {
        // Fallback: download as file
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'prompt_state.json';
        a.click();
        URL.revokeObjectURL(url);
        return 'prompt_state.json';
      }
    } catch (error) {
      throw error;
    }
  }

  async handleSave() {
    try {
      if (!this.currentFileHandle) {
        return this.handleSaveAs();
      }
      
      const fileName = await this.saveToFile(this.currentFileHandle);
      this.loadedFileLabel.textContent = `Saved: ${fileName}`;
      this.logTerminal(`Project saved: ${fileName}`);
    } catch (error) {
      console.error('Save failed:', error);
      alert(`Save failed: ${error.message}`);
    }
  }

  async handleSaveAs() {
    try {
      if (window.showSaveFilePicker) {
        this.currentFileHandle = await window.showSaveFilePicker({
          suggestedName: 'project-state.json',
          types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
        });
        const fileName = await this.saveToFile(this.currentFileHandle);
        this.loadedFileLabel.textContent = `Saved As: ${fileName}`;
        this.logTerminal(`Project saved as: ${fileName}`);
      } else {
        // Fallback
        const fileName = await this.saveToFile(null);
        this.loadedFileLabel.textContent = `Saved As: ${fileName}`;
        this.logTerminal(`Project saved as: ${fileName}`);
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Save As failed:', error);
        alert(`Save As failed: ${error.message}`);
      }
    }
  }

  async applyLoadedState(state) {
    try {
      if (!state) return;

      // Restore simple values
      if (state.basePath !== undefined) {
        this.basePathInput.value = state.basePath;
        this.basePathInput.readOnly = true;  // Make it readonly as requested
      }
      if (state.filter !== undefined) this.filterInput.value = state.filter;
      if (state.role !== undefined) this.roleEl.value = state.role;
      if (state.task !== undefined) this.taskEl.value = state.task;
      if (state.requirements !== undefined) this.requirementsEl.value = state.requirements;
      if (state.folderStructure !== undefined) this.folderStructureEl.value = state.folderStructure;
      if (state.context !== undefined) this.contextEl.value = state.context;
      if (state.promptChain !== undefined) this.promptChainEl.value = state.promptChain;
      if (state.terminal !== undefined) this.terminal.innerText = state.terminal;

      // Load tree from basePath (not from saved state)
      if (state.basePath) {
        this.base = state.basePath;
        // Clear any existing tree data
        this.treeData = null;
        window.currentTreeData = null;
        
        // Load tree from filesystem
        const treeLoaded = await this.loadTree();

        // Restore checkbox selections after tree is loaded
        if (treeLoaded && Array.isArray(state.selectedPaths)) {
          await this.selectPaths(state.selectedPaths);
        }
      }
    } catch (error) {
      console.error('Error applying loaded state:', error);
      alert(`Error applying loaded state: ${error.message}`);
    }
  }

  // Export Operations
  async exportZip() {
    try {
      const zip = new JSZip();
      const root = zip.folder('project');

      // Add text files
      root.file('folderStructure.txt', this.folderStructureEl.value || '');
      root.file('prompt.txt', 
        (this.roleEl.value || '') + '\n\n' + 
        (this.taskEl.value || '') + '\n\n' + 
        (this.requirementsEl.value || '')
      );
      root.file('context.txt', this.contextEl.value || '');
      root.file('promptChain.txt', this.promptChainEl.value || '');
      root.file('meta.json', JSON.stringify({
        basePath: this.basePathInput.value || '',
        filter: this.filterInput.value || ''
      }, null, 2));

      // Add tree structure (placeholder files)
      this.addNodesToZip(root, this.treeData || []);

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'generated-files.zip';
      a.click();
      URL.revokeObjectURL(url);
      
      this.logTerminal('Exported all files as ZIP');
    } catch (error) {
      console.error('ZIP export failed:', error);
      alert(`ZIP export failed: ${error.message}`);
    }
  }

  addNodesToZip(folder, nodes) {
    if (!nodes) return;
    
    nodes.forEach(node => {
      if (node.type === 'directory') {
        const subFolder = folder.folder(node.name);
        this.addNodesToZip(subFolder, node.children);
      } else if (node.type === 'file') {
        folder.file(node.name, `<<file: ${node.path} >>`);
      }
    });
  }

  async exportSelectedFiles() {
    const selectedFiles = this.getSelectedFiles();
    
    if (selectedFiles.length === 0) {
      alert('Please select files to export');
      return;
    }

    try {
      const fileContents = [];
      
      // Read file contents from server
      for (const filePath of selectedFiles) {
        try {
          const response = await fetch(`/api/file?base=${encodeURIComponent(this.base)}&path=${encodeURIComponent(filePath)}`);
          if (response.ok) {
            const fileData = await response.json();
            fileContents.push({
              path: filePath,
              content: fileData.content
            });
          } else {
            fileContents.push({
              path: filePath,
              content: `<<Error reading file: ${filePath}>>`
            });
          }
        } catch (error) {
          fileContents.push({
            path: filePath,
            content: `<<Error reading file: ${filePath} - ${error.message}>>`
          });
        }
      }

      // Create ZIP
      const zip = new JSZip();
      const root = zip.folder('selected-files');

      // Add files to ZIP with directory structure
      fileContents.forEach(file => {
        const pathParts = file.path.split('/');
        let currentFolder = root;
        
        // Create nested folders
        for (let i = 0; i < pathParts.length - 1; i++) {
          currentFolder = currentFolder.folder(pathParts[i]);
        }
        
        // Add file
        currentFolder.file(pathParts[pathParts.length - 1], file.content);
      });

      // Add manifest
      root.file('MANIFEST.txt', 
        `Selected Files Export\n` +
        `Generated: ${new Date().toISOString()}\n` +
        `Total Files: ${selectedFiles.length}\n\n` +
        `Files:\n${selectedFiles.join('\n')}`
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `selected-files-${new Date().getTime()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      
      this.logTerminal(`Exported ${selectedFiles.length} selected files`);
    } catch (error) {
      console.error('Selected files export failed:', error);
      alert(`Export failed: ${error.message}`);
    }
  }

  // Export Markup with saved state name
  async exportMarkup() {
    try {
      const markdown = this.generateCompleteMarkdown();
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      
      // Get saved state name for filename
      let fileName = 'AI_Prompt.md';
      if (this.currentFileHandle) {
        const stateName = this.currentFileHandle.name.replace('.json', '');
        fileName = `${stateName}.md`;
      } else if (this.loadedFileLabel.textContent !== 'No file') {
        // Try to extract name from loaded file label
        const labelText = this.loadedFileLabel.textContent;
        const match = labelText.match(/[Ll]oaded:?\s*(.+?)(?:\.json)?$/);
        if (match && match[1]) {
          fileName = `${match[1].trim()}.md`;
        }
      }
      
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      
      this.logTerminal(`Exported markup as: ${fileName}`);
    } catch (error) {
      console.error('Markup export failed:', error);
      alert(`Export failed: ${error.message}`);
    }
  }

  // Preview and Markdown
  configureMarked() {
    marked.setOptions({
      breaks: true,
      gfm: true,
      sanitize: false
    });
  }

  generateCompleteMarkdown() {
    return `# Role\n\n${this.roleEl.value}\n\n` +
           `## Task\n\n${this.taskEl.value}\n\n` +
           `## Requirements\n\n${this.requirementsEl.value}\n\n` +
           `## Folder Structure\n\n\`\`\`\n${this.folderStructureEl.value}\n\`\`\`\n\n` +
           `${this.contextEl.value}\n`;
  }

  showPreview() {
    this.currentMarkdownContent = this.generateCompleteMarkdown();
    
    // Render formatted view
    this.previewFormatted.innerHTML = marked.parse(this.currentMarkdownContent);
    
    // Show markup source
    this.previewMarkup.textContent = this.currentMarkdownContent;
    
    // Show modal
    const previewModal = new bootstrap.Modal(document.getElementById('previewModal'));
    previewModal.show();
  }

  async copyToClipboard() {
    try {
      await navigator.clipboard.writeText(this.currentMarkdownContent);
      this.showCopyFeedback();
    } catch (error) {
      console.error('Clipboard copy failed:', error);
      this.fallbackCopyToClipboard();
    }
  }

  showCopyFeedback() {
    const originalHTML = this.copyToClipboardBtn.innerHTML;
    this.copyToClipboardBtn.innerHTML = '<i class="bi bi-check2"></i> Copied!';
    this.copyToClipboardBtn.classList.remove('btn-primary');
    this.copyToClipboardBtn.classList.add('btn-success');
    
    setTimeout(() => {
      this.copyToClipboardBtn.innerHTML = originalHTML;
      this.copyToClipboardBtn.classList.remove('btn-success');
      this.copyToClipboardBtn.classList.add('btn-primary');
    }, 2000);
  }

  fallbackCopyToClipboard() {
    const textArea = document.createElement('textarea');
    textArea.value = this.currentMarkdownContent;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    this.showCopyFeedback();
  }

  downloadPrompt() {
    const markdown = this.generateCompleteMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AI_Prompt.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  // Utility Methods
  execCommand(command, logMessage = '') {
    document.execCommand(command);
    if (logMessage) this.logTerminal(logMessage);
  }

  handleNewProject() {
    if (confirm('Create new project? This will clear all current data.')) {
      // Clear all fields
      this.roleEl.value = '= Role';
      this.taskEl.value = '= Task';
      this.requirementsEl.value = '= Requirements';
      this.promptChainEl.value = '';
      this.folderStructureEl.value = '';
      this.contextEl.value = '';
      this.terminal.innerHTML = '';
      this.basePathInput.value = '';
      this.basePathInput.readOnly = false;
      this.filterInput.value = '';
      
      // Clear tree selections
      document.querySelectorAll('#treeContainer input[type=checkbox]').forEach(checkbox => {
        checkbox.checked = false;
      });
      
      this.logTerminal('New project created');
      this.saveState();
    }
  }

  handleExit() {
    if (confirm('Are you sure you want to exit?')) {
      window.close();
    }
  }

  showSettings() {
    alert('Settings feature coming soon!');
  }

  showAbout() {
    const aboutModal = new bootstrap.Modal(document.getElementById('aboutModal'));
    aboutModal.show();
  }
}

// Initialize the application when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  window.app = new PromptArchitectApp();
});