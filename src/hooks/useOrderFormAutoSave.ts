import { useState, useEffect, useCallback, useRef } from 'react';
import { useOrderAutoSave, usePreventDataLoss, OrderFormData } from '../utils/orderAutoSave';
import { AutoSaveState, AutoSaveStatus } from '../components/Orders/AutoSaveIndicator';

interface UseOrderFormAutoSaveOptions {
  enabled?: boolean;
  saveInterval?: number;
}

export const useOrderFormAutoSave = (options: UseOrderFormAutoSaveOptions = {}) => {
  const { enabled = true, saveInterval = 2000 } = options;
  const { saveOrderData, loadOrderData, clearOrderData, hasUnsavedData, getLastSavedTime } = useOrderAutoSave();
  
  const [autoSaveState, setAutoSaveState] = useState<AutoSaveState>({
    status: 'idle',
    lastSaved: null,
    error: null,
    hasUnsavedChanges: false,
  });

  const [showDraftModal, setShowDraftModal] = useState(false);
  const [draftData, setDraftData] = useState<OrderFormData | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedDataRef = useRef<string>('');

  // Check for existing draft on mount
  useEffect(() => {
    if (enabled && hasUnsavedData()) {
      const savedData = loadOrderData();
      if (savedData && savedData.orderItems && savedData.orderItems.length > 0) {
        setDraftData(savedData);
        setShowDraftModal(true);
        setAutoSaveState(prev => ({
          ...prev,
          status: 'restored',
          lastSaved: getLastSavedTime(),
        }));
      }
    }
  }, [enabled, hasUnsavedData, loadOrderData, getLastSavedTime]);

  // Auto-save function with debouncing
  const performAutoSave = useCallback(async (data: OrderFormData) => {
    if (!enabled) return;

    try {
      // Check if data has actually changed
      const serializedData = JSON.stringify(data);
      if (serializedData === lastSavedDataRef.current) {
        return; // No changes, skip save
      }

      setAutoSaveState(prev => ({ ...prev, status: 'saving', error: null }));
      
      // Clear existing timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Set new timeout for debounced save
      saveTimeoutRef.current = setTimeout(() => {
        try {
          saveOrderData(data);
          lastSavedDataRef.current = serializedData;
          
          setAutoSaveState({
            status: 'saved',
            lastSaved: new Date(),
            error: null,
            hasUnsavedChanges: false,
          });

          // Reset to idle after 3 seconds
          setTimeout(() => {
            setAutoSaveState(prev => ({ ...prev, status: 'idle' }));
          }, 3000);

        } catch (error: any) {
          console.error('Auto-save failed:', error);
          setAutoSaveState({
            status: 'error',
            lastSaved: null,
            error: error.message || 'Save failed',
            hasUnsavedChanges: true,
          });
        }
      }, saveInterval);

    } catch (error: any) {
      console.error('Auto-save preparation failed:', error);
      setAutoSaveState({
        status: 'error',
        lastSaved: null,
        error: error.message || 'Save preparation failed',
        hasUnsavedChanges: true,
      });
    }
  }, [enabled, saveOrderData, saveInterval]);

  // Mark as having unsaved changes
  const markAsChanged = useCallback(() => {
    setAutoSaveState(prev => ({ ...prev, hasUnsavedChanges: true }));
  }, []);

  // Clear auto-save data
  const clearAutoSave = useCallback(() => {
    clearOrderData();
    setAutoSaveState({
      status: 'idle',
      lastSaved: null,
      error: null,
      hasUnsavedChanges: false,
    });
    lastSavedDataRef.current = '';
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
  }, [clearOrderData]);

  // Handle draft restoration
  const restoreDraft = useCallback(() => {
    setShowDraftModal(false);
    return draftData;
  }, [draftData]);

  // Handle draft discard
  const discardDraft = useCallback(() => {
    clearAutoSave();
    setShowDraftModal(false);
    setDraftData(null);
  }, [clearAutoSave]);

  // Handle draft modal cancel
  const cancelDraftRestore = useCallback(() => {
    setShowDraftModal(false);
    // Keep the draft data but don't restore it
  }, []);

  // Force save function for immediate saves
  const forceSave = useCallback((data: OrderFormData) => {
    if (!enabled) return;

    try {
      saveOrderData(data);
      lastSavedDataRef.current = JSON.stringify(data);
      
      setAutoSaveState({
        status: 'saved',
        lastSaved: new Date(),
        error: null,
        hasUnsavedChanges: false,
      });

      console.log('💾 Force save completed');
    } catch (error: any) {
      console.error('Force save failed:', error);
      setAutoSaveState({
        status: 'error',
        lastSaved: null,
        error: error.message || 'Force save failed',
        hasUnsavedChanges: true,
      });
    }
  }, [enabled, saveOrderData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Use prevent data loss hook
  usePreventDataLoss(autoSaveState.hasUnsavedChanges);

  return {
    autoSaveState,
    performAutoSave,
    markAsChanged,
    clearAutoSave,
    forceSave,
    showDraftModal,
    draftData,
    restoreDraft,
    discardDraft,
    cancelDraftRestore,
  };
};