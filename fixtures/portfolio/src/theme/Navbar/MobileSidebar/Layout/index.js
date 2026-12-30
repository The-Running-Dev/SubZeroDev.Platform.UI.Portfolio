// The phone menu always opens on the site's own three pages, as on the live site.
import React from 'react';

export default ({ header, primaryMenu }) => (
  <div className="navbar-sidebar">
    {header}
    <div className="navbar-sidebar__items"><div className="navbar-sidebar__item menu">{primaryMenu}</div></div>
  </div>
);
