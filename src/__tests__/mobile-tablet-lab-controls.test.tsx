import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MobileLabControlDock } from '@/components/engineering-lab/Shared/MobileLabControlDock';

describe('Batch 2: Mobile & Tablet Interactive Control for Virtual Lab', () => {
  it('renders MobileLabControlDock with parts, inspect, and simulation controls', () => {
    const onToggleBrowser = vi.fn();
    const onToggleInspector = vi.fn();
    const onToggleSimulation = vi.fn();

    render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
        onToggleSimulation={onToggleSimulation}
        onToggleBrowser={onToggleBrowser}
        onToggleInspector={onToggleInspector}
        componentCount={5}
      />
    );

    expect(screen.getByTestId('mobile-lab-control-dock')).toBeInTheDocument();
    expect(screen.getByText('+ Parts')).toBeInTheDocument();
    expect(screen.getByText('Inspect')).toBeInTheDocument();
    expect(screen.getByText('Run')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    fireEvent.click(screen.getByText('+ Parts'));
    expect(onToggleBrowser).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Inspect'));
    expect(onToggleInspector).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Run'));
    expect(onToggleSimulation).toHaveBeenCalledTimes(1);
  });

  it('renders Stop state when simulation is actively running', () => {
    const onToggleSimulation = vi.fn();

    render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={true}
        onToggleSimulation={onToggleSimulation}
      />
    );

    const stopButton = screen.getByText('Stop');
    expect(stopButton).toBeInTheDocument();

    fireEvent.click(stopButton);
    expect(onToggleSimulation).toHaveBeenCalledTimes(1);
  });

  it('renders contextual actions when a component is selected (Rotate, Mirror, Duplicate, Delete)', () => {
    const onRotate = vi.fn();
    const onMirror = vi.fn();
    const onDuplicate = vi.fn();
    const onDelete = vi.fn();

    render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
        selectedCompId="comp_r1"
        onRotateComponent={onRotate}
        onMirrorComponent={onMirror}
        onDuplicateComponent={onDuplicate}
        onDeleteComponent={onDelete}
      />
    );

    const rotateBtn = screen.getByTitle('Rotate 90°');
    const mirrorBtn = screen.getByTitle('Mirror / Flip');
    const duplicateBtn = screen.getByTitle('Duplicate');
    const deleteBtn = screen.getByTitle('Delete Component');

    expect(rotateBtn).toBeInTheDocument();
    expect(mirrorBtn).toBeInTheDocument();
    expect(duplicateBtn).toBeInTheDocument();
    expect(deleteBtn).toBeInTheDocument();

    fireEvent.click(rotateBtn);
    expect(onRotate).toHaveBeenCalledWith('comp_r1');

    fireEvent.click(mirrorBtn);
    expect(onMirror).toHaveBeenCalledWith('comp_r1');

    fireEvent.click(duplicateBtn);
    expect(onDuplicate).toHaveBeenCalledWith('comp_r1');

    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith('comp_r1');
  });

  it('renders contextual wire delete action when wire is selected', () => {
    const onDeleteWire = vi.fn();

    render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
        selectedWireId="wire_w1"
        onDeleteWire={onDeleteWire}
      />
    );

    const delWireBtn = screen.getByTitle('Delete Wire');
    expect(delWireBtn).toBeInTheDocument();

    fireEvent.click(delWireBtn);
    expect(onDeleteWire).toHaveBeenCalledWith('wire_w1');
  });

  it('triggers Undo and Redo when available', () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();

    render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
        canUndo={true}
        onUndo={onUndo}
        canRedo={true}
        onRedo={onRedo}
      />
    );

    const undoBtn = screen.getByTitle('Undo');
    const redoBtn = screen.getByTitle('Redo');

    fireEvent.click(undoBtn);
    expect(onUndo).toHaveBeenCalledTimes(1);

    fireEvent.click(redoBtn);
    expect(onRedo).toHaveBeenCalledTimes(1);
  });

  it('supports minimizing to floating FAB and expanding back', () => {
    render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
      />
    );

    const minimizeBtn = screen.getByTitle('Minimize Mobile Controls');
    fireEvent.click(minimizeBtn);

    // Dock is minimized into FAB
    expect(screen.queryByTestId('mobile-lab-control-dock')).not.toBeInTheDocument();
    const expandBtn = screen.getByTitle('Expand Mobile Controls Dock');
    expect(expandBtn).toBeInTheDocument();

    fireEvent.click(expandBtn);
    // Restored
    expect(screen.getByTestId('mobile-lab-control-dock')).toBeInTheDocument();
  });

  it('supports Wire Mode toggle and Zoom to Fit in schematic mode with >= 44px touch targets', () => {
    const onToggleToolMode = vi.fn();
    const onZoomFit = vi.fn();

    const { rerender } = render(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
        toolMode="select"
        onToggleToolMode={onToggleToolMode}
        onZoomFit={onZoomFit}
      />
    );

    // Select mode button
    const selectModeBtn = screen.getByTitle('Switch to Wire Mode (W)');
    expect(selectModeBtn).toBeInTheDocument();
    expect(selectModeBtn.className).toContain('min-h-[44px]');
    expect(selectModeBtn.className).toContain('min-w-[44px]');

    fireEvent.click(selectModeBtn);
    expect(onToggleToolMode).toHaveBeenCalledTimes(1);

    // Rerender in Wire mode
    rerender(
      <MobileLabControlDock
        activeMode="schematic"
        isSimulating={false}
        toolMode="wire"
        onToggleToolMode={onToggleToolMode}
        onZoomFit={onZoomFit}
      />
    );

    const wireModeBtn = screen.getByTitle('Switch to Select Mode (V)');
    expect(wireModeBtn).toBeInTheDocument();

    // Zoom Fit
    const zoomFitBtn = screen.getByTitle('Zoom to Fit Canvas (F)');
    expect(zoomFitBtn).toBeInTheDocument();
    expect(zoomFitBtn.className).toContain('min-h-[44px]');
    expect(zoomFitBtn.className).toContain('min-w-[44px]');

    fireEvent.click(zoomFitBtn);
    expect(onZoomFit).toHaveBeenCalledTimes(1);
  });
});
