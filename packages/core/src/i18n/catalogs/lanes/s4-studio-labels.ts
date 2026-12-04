/**
 * Message keys owned by slice S4 for the studio display labels (contrasting dimensions and
 * measured parameters). Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  's4.contrasting.dim.dim-mass-vol-ratio': 'Mass-to-Volume Ratio (Density Invariance)',
  's4.contrasting.dim.dim-displacement-equilibrium': 'Liquid Displacement Equilibrium',
  's4.contrasting.dim.dim-absolute-weight': 'Total Weight / Absolute Mass (grams)',
  's4.contrasting.dim.dim-geometric-shape': 'Aspect Ratio & Surface Flatness',
  's4.contrasting.dim.dim-material-purity': 'Pure Metal vs Organic Material Classification',
  's4.contrasting.dim.dim-squared-distance-penalty':
    'Squared Distance & Non-Linear Outlier Sensitivity',
  's4.contrasting.dim.dim-sample-dispersion-normalization':
    'Sample Size Normalization (Degrees of Freedom)',
  's4.contrasting.dim.dim-raw-range-extremum': 'Raw Range (Max Distance - Min Distance)',
  's4.contrasting.dim.dim-cardinal-direction-bias': 'Horizontal vs Vertical Directional Angle',
  's4.contrasting.dim.dim-sensitivity-recall-ratio':
    'Sensitivity / Recall Rate (True Positives / Actual Positives)',
  's4.contrasting.dim.dim-positive-predictive-value':
    'Precision / Positive Predictive Value (True Positives / Predicted Positives)',
  's4.contrasting.dim.dim-raw-accuracy-prevalence-trap':
    'Raw Classification Accuracy (TP + TN) / Total',
  's4.contrasting.dim.dim-absolute-test-count': 'Total Patient Cohort Volume (10,000)',
  's4.contrasting.dim.dim-thickness-conductivity-ratio':
    'Thickness-to-Conductivity Ratio (R-Value = L / k)',
  's4.contrasting.dim.dim-heat-flux-reciprocal':
    'Inversion of Conductive Heat Transfer (Fourier Resistance)',
  's4.contrasting.dim.dim-absolute-wall-thickness': 'Total Wall Thickness (centimeters)',
  's4.contrasting.dim.dim-material-density-heaviness': 'Material Density & Structural Heaviness',
  's4.contrasting.dim.dim-cache-line-granularity':
    'Cache Line Spatial Granularity (64-Byte Coherence Unit)',
  's4.contrasting.dim.dim-coherence-invalidation-rate':
    'Coherence State Invalidation Overhead (MESI Bouncing)',
  's4.contrasting.dim.dim-software-index-separation': 'Logical Software Index Independence',
  's4.contrasting.dim.dim-total-operation-count': 'Total Arithmetic Instruction Count',
  's4.contrasting.param.cache_line_bytes': 'Cache line (bytes)',
  's4.contrasting.param.conductivity': 'Conductivity (W/m·K)',
  's4.contrasting.param.fn': 'False negatives',
  's4.contrasting.param.fp': 'False positives',
  's4.contrasting.param.invalidation_count': 'Invalidations',
  's4.contrasting.param.mass_g': 'Mass (g)',
  's4.contrasting.param.mean_error': 'Mean error',
  's4.contrasting.param.median_dist': 'Median distance',
  's4.contrasting.param.outlier_dist': 'Outlier distance',
  's4.contrasting.param.range': 'Range',
  's4.contrasting.param.raw_accuracy': 'Raw accuracy (%)',
  's4.contrasting.param.stride_bytes': 'Stride (bytes)',
  's4.contrasting.param.thickness_m': 'Thickness (m)',
  's4.contrasting.param.threads': 'Threads',
  's4.contrasting.param.tn': 'True negatives',
  's4.contrasting.param.tp': 'True positives',
  's4.contrasting.param.volume_cm3': 'Volume (cm³)',
}
