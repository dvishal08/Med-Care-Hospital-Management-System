import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import React from 'react';

describe('Simple Test', () => {
  it('should render', () => {
    render(<div>Hello World</div>);
    expect(screen.getByText('Hello World')).toBeTruthy();
  });
});
