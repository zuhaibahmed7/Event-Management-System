import React from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import ExploreEvents from '../public/ExploreEvents.jsx';

export default function AttendeeBrowse() {
  return (
    <DashboardLayout
      breadcrumbs={[
        { label: 'Attendee', to: '/attendee' },
        { label: 'Browse Events' },
      ]}
    >
      <ExploreEvents embedded eventBasePath="/events" />
    </DashboardLayout>
  );
}
