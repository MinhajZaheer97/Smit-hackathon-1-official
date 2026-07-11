/* ============================================
   MaintainIQ — Shared Data Layer (store.js)
   localStorage: assets, issues
   sessionStorage: logged-in user session
   ============================================ */

var MIQ = (function () {
  'use strict';

  var ASSETS_KEY = 'miq_assets';
  var ISSUES_KEY = 'miq_issues';
  var SESSION_KEY = 'miq_session';

  var STATUSES = {
    OPERATIONAL: 'Operational',
    ISSUE_REPORTED: 'Issue Reported',
    UNDER_INSPECTION: 'Under Inspection',
    UNDER_MAINTENANCE: 'Under Maintenance',
    RESOLVED: 'Resolved'
  };

  var TECHNICIANS = ['Ravi Kumar', 'Anita Sharma', 'John Mathew'];

  /* ---------- Seed data ---------- */
  function defaultAssets() {
    var now = new Date().toISOString();
    function seedHistory(name) {
      return [{
        action: 'Asset registered',
        actor: 'System',
        timestamp: now,
        notes: name + ' added to the asset registry.'
      }];
    }
    return [
      { code: 'AST-1001', name: 'Classroom Projector 01', category: 'Electronics', location: 'Block A - Room 101', status: STATUSES.OPERATIONAL, registeredAt: now, history: seedHistory('Classroom Projector 01') },
      { code: 'AST-1002', name: 'Central AC Unit 02', category: 'HVAC', location: 'Block B - Server Room', status: STATUSES.OPERATIONAL, registeredAt: now, history: seedHistory('Central AC Unit 02') },
      { code: 'AST-1003', name: 'Water Purifier 03', category: 'Appliances', location: 'Block A - Cafeteria', status: STATUSES.OPERATIONAL, registeredAt: now, history: seedHistory('Water Purifier 03') },
      { code: 'AST-1004', name: 'Elevator Lift 04', category: 'Machinery', location: 'Block C - Main Lobby', status: STATUSES.OPERATIONAL, registeredAt: now, history: seedHistory('Elevator Lift 04') },
      { code: 'AST-1005', name: 'Fire Extinguisher 05', category: 'Safety', location: 'Block B - Corridor 2F', status: STATUSES.OPERATIONAL, registeredAt: now, history: seedHistory('Fire Extinguisher 05') },
      { code: 'AST-1006', name: 'Smart Board 06', category: 'Electronics', location: 'Block A - Room 204', status: STATUSES.OPERATIONAL, registeredAt: now, history: seedHistory('Smart Board 06') }
    ];
  }

  function seedIfEmpty() {
    if (!localStorage.getItem(ASSETS_KEY)) {
      localStorage.setItem(ASSETS_KEY, JSON.stringify(defaultAssets()));
    }
    if (!localStorage.getItem(ISSUES_KEY)) {
      localStorage.setItem(ISSUES_KEY, JSON.stringify([]));
    }
  }

  function resetDemoData() {
    localStorage.removeItem(ASSETS_KEY);
    localStorage.removeItem(ISSUES_KEY);
    seedIfEmpty();
  }

  /* ---------- Assets ---------- */
  function getAssets() {
    seedIfEmpty();
    try {
      return JSON.parse(localStorage.getItem(ASSETS_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveAssets(assets) {
    localStorage.setItem(ASSETS_KEY, JSON.stringify(assets));
  }

  function getAssetByCode(code) {
    if (!code) return null;
    var target = String(code).trim().toUpperCase();
    var assets = getAssets();
    for (var i = 0; i < assets.length; i++) {
      if (assets[i].code.toUpperCase() === target) return assets[i];
    }
    return null;
  }

  function addAsset(asset) {
    var assets = getAssets();
    var exists = assets.some(function (a) {
      return a.code.toUpperCase() === asset.code.toUpperCase();
    });
    if (exists) {
      return { ok: false, error: 'An asset with code "' + asset.code + '" already exists.' };
    }
    asset.status = STATUSES.OPERATIONAL;
    asset.registeredAt = new Date().toISOString();
    asset.history = [{
      action: 'Asset registered',
      actor: 'Admin',
      timestamp: asset.registeredAt,
      notes: asset.name + ' added to the asset registry.'
    }];
    assets.push(asset);
    saveAssets(assets);
    return { ok: true, asset: asset };
  }

  function updateAssetStatus(code, status, actor, notes) {
    var assets = getAssets();
    for (var i = 0; i < assets.length; i++) {
      if (assets[i].code.toUpperCase() === String(code).toUpperCase()) {
        assets[i].status = status;
        assets[i].history.push({
          action: 'Status changed to "' + status + '"',
          actor: actor || 'System',
          timestamp: new Date().toISOString(),
          notes: notes || ''
        });
        saveAssets(assets);
        return assets[i];
      }
    }
    return null;
  }

  function appendAssetHistory(code, action, actor, notes) {
    var assets = getAssets();
    for (var i = 0; i < assets.length; i++) {
      if (assets[i].code.toUpperCase() === String(code).toUpperCase()) {
        assets[i].history.push({
          action: action,
          actor: actor || 'System',
          timestamp: new Date().toISOString(),
          notes: notes || ''
        });
        saveAssets(assets);
        return assets[i];
      }
    }
    return null;
  }

  /* ---------- Issues ---------- */
  function getIssues() {
    seedIfEmpty();
    try {
      return JSON.parse(localStorage.getItem(ISSUES_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveIssues(issues) {
    localStorage.setItem(ISSUES_KEY, JSON.stringify(issues));
  }

  function nextIssueNumber() {
    var issues = getIssues();
    var max = 0;
    issues.forEach(function (iss) {
      var n = parseInt(String(iss.number).replace('ISS-', ''), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return 'ISS-' + String(max + 1001);
  }

  function reportIssue(assetCode, description, reporterName) {
    var asset = getAssetByCode(assetCode);
    if (!asset) return { ok: false, error: 'Asset not found.' };

    var issue = {
      number: nextIssueNumber(),
      assetCode: asset.code,
      assetName: asset.name,
      description: description,
      reporter: reporterName || 'Anonymous',
      status: 'Reported',
      assignedTo: null,
      reportedAt: new Date().toISOString(),
      resolvedAt: null,
      maintenanceLog: null
    };
    var issues = getIssues();
    issues.push(issue);
    saveIssues(issues);

    // Business rule: asset status -> Issue Reported + immutable history entry
    updateAssetStatus(asset.code, STATUSES.ISSUE_REPORTED,
      issue.reporter,
      'Issue ' + issue.number + ' reported: ' + description);

    return { ok: true, issue: issue };
  }

  function assignIssue(issueNumber, technician) {
    var issues = getIssues();
    for (var i = 0; i < issues.length; i++) {
      if (issues[i].number === issueNumber) {
        issues[i].assignedTo = technician;
        saveIssues(issues);
        appendAssetHistory(issues[i].assetCode,
          'Issue ' + issueNumber + ' assigned to ' + technician,
          'Admin', '');
        return { ok: true, issue: issues[i] };
      }
    }
    return { ok: false, error: 'Issue not found.' };
  }

  function updateIssueStatus(issueNumber, newStatus, actor, maintenanceLog) {
    var issues = getIssues();
    for (var i = 0; i < issues.length; i++) {
      if (issues[i].number === issueNumber) {
        issues[i].status = newStatus;

        var assetStatus = null;
        var historyNotes = '';

        if (newStatus === 'Under Inspection') {
          assetStatus = STATUSES.UNDER_INSPECTION;
        } else if (newStatus === 'Under Maintenance') {
          assetStatus = STATUSES.UNDER_MAINTENANCE;
        } else if (newStatus === 'Resolved') {
          assetStatus = STATUSES.OPERATIONAL;
          issues[i].resolvedAt = new Date().toISOString();
          issues[i].maintenanceLog = maintenanceLog || null;
          if (maintenanceLog) {
            historyNotes = 'Notes: ' + maintenanceLog.notes +
              ' | Parts changed: ' + (maintenanceLog.parts || 'None') +
              ' | Repair cost: ₹' + maintenanceLog.cost;
          }
        }

        saveIssues(issues);

        if (assetStatus) {
          var action = newStatus === 'Resolved'
            ? 'Issue ' + issueNumber + ' resolved — asset back to Operational'
            : 'Issue ' + issueNumber + ' moved to "' + newStatus + '"';
          var assets = getAssets();
          for (var j = 0; j < assets.length; j++) {
            if (assets[j].code.toUpperCase() === issues[i].assetCode.toUpperCase()) {
              assets[j].status = assetStatus;
              assets[j].history.push({
                action: action,
                actor: actor || 'Technician',
                timestamp: new Date().toISOString(),
                notes: historyNotes
              });
              saveAssets(assets);
              break;
            }
          }
        }

        return { ok: true, issue: issues[i] };
      }
    }
    return { ok: false, error: 'Issue not found.' };
  }

  /* ---------- Session ---------- */
  function login(role, name) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      role: role,
      name: name,
      loggedInAt: new Date().toISOString()
    }));
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'login.html';
  }

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch (e) {
      return null;
    }
  }

  function requireRole(role) {
    var session = getSession();
    if (!session || session.role !== role) {
      window.location.href = 'login.html';
      return null;
    }
    return session;
  }

  /* ---------- Helpers ---------- */
  function formatDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) +
      ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  function statusBadgeClass(status) {
    switch (status) {
      case STATUSES.OPERATIONAL: return 'badge badge-operational';
      case STATUSES.ISSUE_REPORTED: return 'badge badge-issue';
      case STATUSES.UNDER_INSPECTION: return 'badge badge-inspection';
      case STATUSES.UNDER_MAINTENANCE: return 'badge badge-maintenance';
      case STATUSES.RESOLVED: return 'badge badge-resolved';
      case 'Reported': return 'badge badge-reported';
      case 'Under Inspection': return 'badge badge-inspection';
      case 'Under Maintenance': return 'badge badge-maintenance';
      case 'Resolved': return 'badge badge-resolved';
      default: return 'badge badge-neutral';
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var toastTimer = null;
  function toast(message, type) {
    var el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.className = 'toast show' + (type === 'error' ? ' toast-error' : type === 'success' ? ' toast-success' : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.className = 'toast';
    }, 3200);
  }

  /* ---------- Public API ---------- */
  return {
    STATUSES: STATUSES,
    TECHNICIANS: TECHNICIANS,
    seedIfEmpty: seedIfEmpty,
    resetDemoData: resetDemoData,
    getAssets: getAssets,
    getAssetByCode: getAssetByCode,
    addAsset: addAsset,
    updateAssetStatus: updateAssetStatus,
    appendAssetHistory: appendAssetHistory,
    getIssues: getIssues,
    reportIssue: reportIssue,
    assignIssue: assignIssue,
    updateIssueStatus: updateIssueStatus,
    login: login,
    logout: logout,
    getSession: getSession,
    requireRole: requireRole,
    formatDate: formatDate,
    statusBadgeClass: statusBadgeClass,
    escapeHtml: escapeHtml,
    toast: toast
  };
})();

// Seed defaults on every page load
MIQ.seedIfEmpty();
